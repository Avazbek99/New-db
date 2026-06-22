'use client';

import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/common/language-switcher';
import { useAuth } from '@/hooks/use-auth';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  phone: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const t = useTranslations('auth');
  const { register: registerUser, isLoading } = useAuth();

  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterForm) => {
    await registerUser(data);
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <LanguageSwitcher />
      </div>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">{t('registerTitle')}</CardTitle>
        </CardHeader>

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('firstName')}</Label>
                <Input {...form.register('firstName')} />
              </div>
              <div className="space-y-2">
                <Label>{t('lastName')}</Label>
                <Input {...form.register('lastName')} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('email')}</Label>
              <Input type="email" {...form.register('email')} />
            </div>

            <div className="space-y-2">
              <Label>{t('phone')}</Label>
              <Input type="tel" placeholder="+998" {...form.register('phone')} />
            </div>

            <div className="space-y-2">
              <Label>{t('password')}</Label>
              <Input type="password" {...form.register('password')} />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isLoading}>
              {t('register')}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">
                {t('login')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
