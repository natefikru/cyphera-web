import { DelegationStruct as MetaMaskDelegationStruct } from '@metamask-private/delegator-core-viem';
import { getProductTokenId } from '@/lib/web3/delegation/utils';
import { type SubscribeRequest } from '@/lib/web3/delegation/types';

/**
 * Submits a subscription request to the Golang backend
 * @param productId - The ID of the product being subscribed to
 * @param delegation - The signed delegation from the smart account
 * @param smartAccountAddress - The subscriber's smart account address
 * @returns Promise with the result of the subscription request
 */
export async function submitSubscription(
  productId: string,
  delegation: MetaMaskDelegationStruct,
  smartAccountAddress: string
): Promise<{ success: boolean; message: string; data?: any }> {
  try {
    // First, ensure we have all required data
    if (!delegation) {
      throw new Error('Delegation is required for subscription');
    }

    if (!smartAccountAddress) {
      throw new Error('Smart account address is required for subscription');
    }

    if (!productId) {
      throw new Error('Product ID is required for subscription');
    }

    // Create a mock product token ID if needed
    // In a real implementation, this would come from the product data
    const productTokenId = getProductTokenId(productId);

    // Prepare the subscription request
    const subscribeRequest: SubscribeRequest = {
      subscriber_address: smartAccountAddress,
      product_token_id: productTokenId,
      delegation: delegation,
    };

    console.log('Prepared subscription request:', subscribeRequest);

    const response = await fetch(`/api/products/${productId}/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(subscribeRequest),
    });

    // Parse the response
    let responseData;
    try {
      responseData = await response.json();
    } catch (error) {
      console.error('Failed to parse subscription response:', error);
      throw new Error('Invalid response from subscription endpoint');
    }

    // Check if the request was successful
    if (!response.ok) {
      const errorMessage = responseData?.message || 'Failed to create subscription';
      console.error('Subscription request failed:', errorMessage, responseData);
      throw new Error(errorMessage);
    }

    // Return the successful response
    return {
      success: true,
      message: responseData?.message || 'Subscription created successfully',
      data: responseData,
    };
  } catch (error) {
    console.error('Error submitting subscription:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Failed to subscribe to product',
    };
  }
}
