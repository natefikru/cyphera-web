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
import { useUpdateProduct } from '@/lib/hooks/use-merchant-data';

interface PublishProductDialogProps {
  productId: string;
}

export function PublishProductDialog({ productId }: PublishProductDialogProps) {
  const { toast } = useToast();
  const updateProductMutation = useUpdateProduct();

  const handlePublish = async (productId: string) => {
    try {
      await updateProductMutation.mutateAsync({ 
        id: productId, 
        data: { active: true } 
      });

      toast({
        title: 'Success',
        description: 'Product published successfully',
      });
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
