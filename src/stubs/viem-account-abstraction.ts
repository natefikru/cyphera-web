// Temporary stub for 'viem/account-abstraction'.
// Provides minimal no-op exports so that packages depending on the
// account-abstraction helpers compile when smart-account support is disabled.
// Remove this file and alias when you upgrade those packages or re-enable AA.

export const entryPoint06Abi = [] as const;
export const entryPoint07Abi = [] as const;
export const entryPoint07Address = '0x0000000000000000000000000000000000000000';
export const entryPoint06Address = '0x0000000000000000000000000000000000000000';

export const toSmartAccount = () => {
  throw new Error('Smart account functionality is disabled in this build.');
};
export const toPackedUserOperation = () => {
  throw new Error('Smart account functionality is disabled in this build.');
};
export const getUserOperationHash = () => '0x';
export const createPaymasterClient = () => ({
  /* noop */
});
export const createBundlerClient = () => ({
  /* noop */
});
export const toMetaMaskSmartAccount = () => {
  throw new Error('Smart account functionality is disabled in this build.');
};
export const Implementation = {} as const;
