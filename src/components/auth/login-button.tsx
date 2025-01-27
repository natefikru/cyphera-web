'use client';

export function LoginButton() {
  return (
    <a
      href="/api/auth/login"
      className="w-full bg-[#6366F1] text-white py-3 px-4 rounded-lg text-center block hover:bg-[#5558DA] transition-colors"
    >
      Continue with Auth0
    </a>
  );
}
