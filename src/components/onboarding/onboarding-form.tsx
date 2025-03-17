'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { onboardingFormSchema, type OnboardingFormValues } from '@/lib/schemas/onboarding';
import { Loader2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import GooglePlacesAutocomplete from 'react-google-places-autocomplete';
import Script from 'next/script';

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export function OnboardingForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setScriptError('Google Maps API key is not configured');
      toast({
        title: 'Configuration Error',
        description: 'Google Maps is not properly configured. Address autocomplete will not be available.',
        variant: 'destructive',
      });
    }
  }, [toast]);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      country: '',
      postal_code: '',
      wallet_address: '',
    },
  });

  // Handle Google Places selection
  const handlePlaceSelect = async (place: any) => {
    if (!place?.value?.place_id) return;

    try {
      const geocoder = new google.maps.Geocoder();
      const result = await new Promise((resolve, reject) => {
        geocoder.geocode(
          { placeId: place.value.place_id },
          (results, status) => {
            if (status === 'OK') {
              resolve(results?.[0]);
            } else {
              reject(status);
            }
          }
        );
      });

      if (!result) return;

      const addressComponents = (result as google.maps.GeocoderResult).address_components;
      let streetNumber = '', route = '', city = '', state = '', country = '', postalCode = '';

      for (const component of addressComponents) {
        const types = component.types;
        if (types.includes('street_number')) {
          streetNumber = component.long_name;
        } else if (types.includes('route')) {
          route = component.long_name;
        } else if (types.includes('locality') || types.includes('sublocality') || types.includes('neighborhood')) {
          if (!city) {
            city = component.long_name;
          }
        } else if (types.includes('administrative_area_level_1')) {
          state = component.short_name;
        } else if (types.includes('country')) {
          country = component.short_name;
        } else if (types.includes('postal_code')) {
          postalCode = component.long_name;
        }
      }

      if (!city) {
        const cityComponent = addressComponents.find(component => 
          component.types.some(type => 
            ['sublocality_level_1', 'neighborhood', 'postal_town'].includes(type)
          )
        );
        if (cityComponent) {
          city = cityComponent.long_name;
        }
      }

      // Update form fields
      form.setValue('address_line1', `${streetNumber} ${route}`.trim());
      form.setValue('city', city);
      form.setValue('state', state);
      form.setValue('country', country);
      form.setValue('postal_code', postalCode);
    } catch (error) {
      console.error('Error fetching address details:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch address details. Please try entering manually.',
        variant: 'destructive',
      });
    }
  };

  const onSubmit = async (data: OnboardingFormValues) => {
    if (!data) {
      console.error('No form data available');
      toast({
        title: 'Error',
        description: 'No form data available. Please try again.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const requestBody = {
        ...data,
        finished_onboarding: true,
      };
      
      const response = await fetch('/api/accounts/onboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error('Failed to update account');
      }

      const responseData = await response.json();

      toast({
        title: 'Success',
        description: 'Your profile has been updated successfully.',
      });

      router.push('/dashboard');
    } catch (error) {
      console.error('Form submission error:', {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update your profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/accounts/onboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          finished_onboarding: true,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to skip onboarding');
      }

      router.push('/dashboard');
    } catch (error) {
      console.error('Error skipping onboarding:', error);
      toast({
        title: 'Error',
        description: 'Failed to skip onboarding. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {GOOGLE_MAPS_API_KEY && (
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`}
          onLoad={() => setIsGoogleLoaded(true)}
          onError={(e) => {
            console.error('Error loading Google Maps:', e);
            setScriptError('Failed to load Google Maps');
            toast({
              title: 'Error',
              description: 'Failed to load Google Maps. Address autocomplete will not be available.',
              variant: 'destructive',
            });
          }}
          strategy="lazyOnload"
        />
      )}
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Complete Your Profile</CardTitle>
          <CardDescription>
            You can optionally provide your details now or update them later from your profile settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form 
              onSubmit={(e) => {
                form.handleSubmit(onSubmit)(e);
              }} 
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>First Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Last Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {!scriptError && (
                <FormItem>
                  <FormLabel>Search Address</FormLabel>
                  <FormControl>
                    {isGoogleLoaded && GOOGLE_MAPS_API_KEY && (
                      <GooglePlacesAutocomplete
                        apiKey={GOOGLE_MAPS_API_KEY}
                        selectProps={{
                          className: "w-full",
                          placeholder: "Start typing your address...",
                          onChange: handlePlaceSelect,
                        }}
                      />
                    )}
                  </FormControl>
                  <FormDescription>
                    Search for your address or enter details manually below
                  </FormDescription>
                </FormItem>
              )}

              <FormField
                control={form.control}
                name="address_line1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address Line 1</FormLabel>
                    <FormControl>
                      <Input placeholder="123 Main St" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address_line2"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address Line 2</FormLabel>
                    <FormControl>
                      <Input placeholder="Apt 4B" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl>
                        <Input placeholder="New York" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State/Province/Region</FormLabel>
                      <FormControl>
                        <Input placeholder="NY" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="postal_code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Postal/ZIP Code</FormLabel>
                      <FormControl>
                        <Input placeholder="10001" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country Code</FormLabel>
                    <FormControl>
                      <Input placeholder="US" maxLength={2} {...field} />
                    </FormControl>
                    <FormDescription>Two-letter country code (e.g., US, GB, FR)</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="wallet_address"
                render={({ field }) => {
                  const value = field.value || '';
                  const hasValue = value !== '';
                  const isValidLength = value.length === 42;
                  const showLengthError = hasValue && !isValidLength;
                  const showLengthSuccess = hasValue && isValidLength;

                  return (
                    <FormItem>
                      <FormLabel>Wallet Address (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="0x..."
                          className={`font-mono ${showLengthError ? 'border-red-500' : ''} ${showLengthSuccess ? 'border-green-500' : ''}`}
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            // Remove spaces and ensure lowercase
                            const cleanValue = value.trim().toLowerCase();
                            field.onChange(cleanValue);
                          }}
                        />
                      </FormControl>
                      <FormDescription className="flex flex-col gap-1">
                        <span>Your Ethereum wallet address for receiving payments</span>
                        <span className="text-xs text-muted-foreground">
                          Must start with &ldquo;0x&rdquo; followed by 40 hexadecimal characters
                        </span>
                        {showLengthError}
                        {showLengthSuccess}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <div className="flex justify-end space-x-4 pt-4">
                <Button type="button" variant="outline" onClick={handleSkip} disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Skipping...
                    </>
                  ) : (
                    'Skip for Now'
                  )}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Details'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
} 