import { DelegationStruct as MetaMaskDelegationStruct } from '@metamask-private/delegator-core-viem';
import { getProductTokenId } from '@/lib/web3/delegation/utils';
import { type SubscribeRequest } from '@/lib/web3/delegation/types';
import { CypheraAPI } from './api';
/**
 * Products API class for handling product-related API requests
 * Extends the base CypheraAPI class
 */
export class SubscribeAPI extends CypheraAPI {
  /**
   * Transform a ProductResponse into a Product with UI-specific fields
   */

  /**
   * Custom serializer for JSON.stringify that handles BigInt conversion
   * Converts BigInt values to strings with format "BigInt(value)"
   */
  private replaceBigInt(key: string, value: any): any {
    if (typeof value === 'bigint') {
      return value.toString();
    }
    return value;
  }

  /**
   * Submits a subscription request to the Golang backend
   * @param productId - The ID of the product being subscribed to
   * @param delegation - The signed delegation from the smart account
   * @param smartAccountAddress - The subscriber's smart account address
   * @returns Promise with the result of the subscription request
   */
  async submitSubscription(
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

      // Process the delegation to handle BigInt values
      const serializedDelegation = JSON.parse(JSON.stringify(delegation, this.replaceBigInt));

      // Prepare the subscription request
      const subscribeRequest: SubscribeRequest = {
        subscriber_address: smartAccountAddress,
        product_token_id: productTokenId,
        delegation: serializedDelegation,
      };

      // Log the API endpoint we're calling
      const apiEndpoint = `/admin/public/products/${productId}/subscribe`;

      // Declare response variable outside the try block to ensure it's accessible throughout
      let response;

      try {
        response = await fetch(`${this.baseUrl}${apiEndpoint}`, {
          method: 'POST',
          headers: {
            'X-API-Key': this.apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(subscribeRequest, this.replaceBigInt),
        });

        // Check for common HTTP errors
        if (response.status === 404) {
          throw new Error(
            `API endpoint not found: ${apiEndpoint}. Ensure the public subscribe route is properly registered.`
          );
        }

        if (response.status >= 500) {
          throw new Error(
            `Server error (${response.status}) while connecting to subscription endpoint`
          );
        }
      } catch (error) {
        throw new Error(
          error instanceof Error
            ? `Network error: ${error.message}`
            : 'Network error while connecting to subscription endpoint'
        );
      }

      // Ensure response exists before proceeding
      if (!response) {
        throw new Error('No response received from the API');
      }

      // Parse the response
      let responseData;
      let responseText = '';

      try {
        // Try to parse the response as JSON
        responseText = await response.text();

        try {
          responseData = JSON.parse(responseText);
        } catch (error) {
          throw new Error(
            `Invalid JSON in response (${response.status}): ${error instanceof Error ? error.message : 'Parse error'}`
          );
        }
      } catch (error) {
        throw new Error(
          error instanceof Error ? error.message : 'Invalid response from subscription endpoint'
        );
      }

      // Check if the request was successful
      if (!response.ok) {
        const errorMessage = responseData?.message || 'Failed to create subscription';
        throw new Error(errorMessage);
      }

      // Return the successful response
      return {
        success: true,
        message: responseData?.message || 'Subscription created successfully',
        data: responseData,
      };
    } catch (error) {
      console.error('Subscription error:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to subscribe to product',
      };
    }
  }
}
