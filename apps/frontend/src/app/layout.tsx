import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'D.B.Agro - Agricultural Monitoring Platform',
  description: 'IoT-based Agricultural Monitoring, Analytics and Decision Support Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
