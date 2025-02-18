'use client';

import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/components/ui/use-toast';
import { useRouter } from 'next/navigation';

interface PublishProductResponse {
  message: string;
  cyphera_product_id: string;
  cyphera_product_token_id: string;
  actalink_payment_link_id: string;
  actalink_subscription_id: string;
}

interface PublishProductDialogProps {
  productId: string;
}

export function PublishProductDialog({ productId }: PublishProductDialogProps) {
  const { toast } = useToast();
  const router = useRouter();

  const handlePublish = async (productId: string) => {
    try {
      const activateResponse = await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          active: true,
        }),
      });

      if (!activateResponse.ok) {
        throw new Error('Failed to publish product');
      }

      const publishResponse = await fetch(`/api/products/${productId}/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      console.log('publishResponse', publishResponse);

      if (!publishResponse.ok) {
        throw new Error('Failed to initiate publish flow');
      }

      const publishData = (await publishResponse.json()) as PublishProductResponse[];

      // Show success toast with information about all published items
      if (publishData.length > 0) {
        const messages = publishData.map((item) => item.message).join('\n');
        toast({
          title: `Successfully Published ${publishData.length} Item${publishData.length > 1 ? 's' : ''}`,
          description: messages,
        });
      }

      router.refresh();
    } catch (error) {
      console.error('Error publishing product:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to publish product',
        variant: 'destructive',
      });
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button>Publish</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Publish Product</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to publish this product? This will make it publicly available.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => handlePublish(productId)}>Publish</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
