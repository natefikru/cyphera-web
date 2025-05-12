'use client';

import { useState } from 'react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import {
  LayoutDashboard,
  Settings,
  Package,
  CreditCard,
  Users2,
  Receipt,
  Wallet,
  LogOut,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useRouter, usePathname } from 'next/navigation';

const iconAnimation = {
  initial: { y: 0, scale: 1 },
  hover: {
    y: -3,
    scale: 1.3,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 10,
    },
  },
};

export function MainSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      const response = await fetch('/api/auth/logout');
      if (response.ok) {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to sign out:', error);
    }
  };

  const navigationLinks = [
    {
      label: 'Dashboard',
      href: '/dashboard',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <LayoutDashboard
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/dashboard' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
    },
    {
      label: 'Customers',
      href: '/customers',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <Users2
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/customers' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
    },
    {
      label: 'Products',
      href: '/products',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <Package
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/products' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
      onClick: () => {
        router.push('/products');
        router.refresh();
      },
    },
    {
      label: 'Subscriptions',
      href: '/subscriptions',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <CreditCard
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/subscriptions' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
      onClick: () => router.push('/subscriptions'),
    },
    {
      label: 'Transactions',
      href: '/transactions',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <Receipt
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/transactions' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
    },
    {
      label: 'Wallets',
      href: '/wallets',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <Wallet
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/wallets' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
    },
    {
      label: 'Settings',
      href: '/settings',
      icon: (
        <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
          <Settings
            className={`h-5 w-5 flex-shrink-0 ${pathname === '/settings' ? 'text-gray-400' : 'text-neutral-700 dark:text-neutral-200'}`}
          />
        </motion.div>
      ),
    },
  ];

  const signOutLink = {
    label: 'Sign Out',
    icon: (
      <motion.div whileHover="hover" initial="initial" variants={iconAnimation}>
        <LogOut className="text-neutral-700 dark:text-neutral-200 h-5 w-5 flex-shrink-0" />
      </motion.div>
    ),
    href: '#',
    onClick: handleSignOut,
  };

  return (
    <Sidebar open={open} setOpen={setOpen}>
      <SidebarBody className="flex flex-col h-full">
        <div className="flex flex-col flex-1">
          {/* Logo */}
          {open ? <Logo /> : <LogoIcon />}

          {/* Navigation Links */}
          <div className="mt-8 flex flex-col gap-2">
            {navigationLinks.map((link, idx) => (
              <SidebarLink
                key={idx}
                link={link}
                className={pathname === link.href ? '[&_span]:text-gray-400' : ''}
              />
            ))}
          </div>
        </div>

        {/* Sign Out Link at Bottom */}
        <div className="mt-auto pt-4 border-t border-neutral-200 dark:border-neutral-700">
          <SidebarLink link={signOutLink} />
        </div>
      </SidebarBody>
    </Sidebar>
  );
}

export const Logo = () => {
  return (
    <Link
      href="/dashboard"
      className="font-normal flex space-x-2 items-center text-sm text-black py-1 relative z-20"
    >
      <div className="h-8 w-8 relative flex-shrink-0">
        <Image
          src="/images/icon.ico"
          alt="Cyphera Logo"
          width={32}
          height={32}
          className="object-contain"
        />
      </div>
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-medium text-black dark:text-white whitespace-pre"
      >
        Cyphera
      </motion.span>
    </Link>
  );
};

export const LogoIcon = () => {
  return (
    <Link
      href="/dashboard"
      className="font-normal flex space-x-2 items-center text-sm text-black py-1 relative z-20"
    >
      <div className="h-8 w-8 relative flex-shrink-0">
        <Image
          src="/images/icon.ico"
          alt="Cyphera Logo"
          width={32}
          height={32}
          className="object-contain"
        />
      </div>
    </Link>
  );
};
