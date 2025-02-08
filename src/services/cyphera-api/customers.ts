import { CypheraAPI } from './api';
import type { Customer, CustomerRequest, CustomerResponse, PaginatedResponse } from '@/types/api';

/**
 * Pagination parameters for customer list requests
 */
interface CustomerPaginationParams {
  limit?: number;
  offset?: number;
}

/**
 * Customers API class for handling customer-related API requests
 * Extends the base CypheraAPI class
 */
export class CustomersAPI extends CypheraAPI {
  /**
   * Transform a CustomerResponse into a Customer with UI-specific fields
   */
  private transformCustomerResponse(data: CustomerResponse): Customer {
    return {
      ...data,
      // Ensure required fields are present
      name: data.name || '',
      email: data.email || '',
      balance: data.balance_in_pennies / 100,
    };
  }

  /**
   * Gets customers for the current account and workspace with pagination
   * @param params - Pagination parameters (limit and offset)
   * @returns Promise with the customers response and pagination metadata
   * @throws Error if the request fails
   */
  async getCustomers(params?: CustomerPaginationParams): Promise<{
    customers: Customer[];
    hasMore: boolean;
    total: number;
  }> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.offset) queryParams.append('offset', params.offset.toString());

    try {
      const response = await fetch(`${this.baseUrl}/customers?${queryParams.toString()}`, {
        method: 'GET',
        headers: this.getHeaders(),
        cache: 'no-store', // Disable caching as we want fresh data
      });

      const data = await this.handleResponse<PaginatedResponse<CustomerResponse>>(response);

      // Verify the response matches the expected structure
      if (data.object !== 'list') {
        throw new Error('Invalid response format');
      }

      return {
        customers: data.data.map((customer) => this.transformCustomerResponse(customer)),
        hasMore: data.has_more,
        total: data.total,
      };
    } catch (error) {
      console.error('Customers fetch failed:', error);
      throw error;
    }
  }

  /**
   * Gets a single customer by ID
   * @param customerId - The ID of the customer to fetch
   * @returns Promise with the customer response
   * @throws Error if the request fails
   */
  async getCustomerById(customerId: string): Promise<Customer> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer fetch failed:', error);
      throw error;
    }
  }

  /**
   * Creates a new customer
   * @param customerData - The customer data to create
   * @returns Promise with the created customer response
   * @throws Error if the request fails
   */
  async createCustomer(customerData: CustomerRequest): Promise<Customer> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    console.log('customerData', customerData);

    try {
      const response = await fetch(`${this.baseUrl}/customers`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(customerData),
      });

      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer creation failed:', error);
      throw error;
    }
  }

  /**
   * Updates a customer
   * @param customerId - The ID of the customer to update
   * @param customerData - The customer data to update
   * @returns Promise with the updated customer response
   * @throws Error if the request fails
   */
  async updateCustomer(
    customerId: string,
    customerData: Partial<CustomerRequest>
  ): Promise<Customer> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(customerData),
      });

      const data = await this.handleResponse<CustomerResponse>(response);
      return this.transformCustomerResponse(data);
    } catch (error) {
      console.error('Customer update failed:', error);
      throw error;
    }
  }

  /**
   * Deletes a customer
   * @param customerId - The ID of the customer to delete
   * @returns Promise<void>
   * @throws Error if the request fails
   */
  async deleteCustomer(customerId: string): Promise<void> {
    if (!this.auth0_token) {
      throw new Error('No access token provided');
    }

    try {
      const response = await fetch(`${this.baseUrl}/customers/${customerId}`, {
        method: 'DELETE',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      // Don't try to parse the response for DELETE operations
    } catch (error) {
      console.error('Customer deletion failed:', error);
      throw error;
    }
  }
}
