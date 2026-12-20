import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail, Lock, ArrowLeft } from 'lucide-react';
import CatFamilyIllustration from '@/components/CatFamilyIllustration';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/PasswordInput';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const authSchema = z.object({
  email: z.string().email('Ugyldig e-postadresse'),
  password: z.string().min(6, 'Passord må være minst 6 tegn'),
});

const resetSchema = z.object({
  email: z.string().email('Ugyldig e-postadresse'),
});

const newPasswordSchema = z.object({
  password: z.string().min(6, 'Passord må være minst 6 tegn'),
  confirmPassword: z.string().min(6, 'Passord må være minst 6 tegn'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passordene må være like",
  path: ["confirmPassword"],
});

// Read before the sign-in client clears the link details from the address.
const initialLinkType = new URLSearchParams(window.location.hash.substring(1)).get('type');

type AuthFormData = z.infer<typeof authSchema>;
type ResetFormData = z.infer<typeof resetSchema>;
type NewPasswordFormData = z.infer<typeof newPasswordSchema>;

function AuthBrand({ heading = false }: { heading?: boolean }) {
  return (
    <div className="space-y-3">
      <CatFamilyIllustration className="mx-auto w-full max-w-sm" />
      {heading ? (
        <h1 className="text-2xl font-bold"><Link to="/">BreedingBoard</Link></h1>
      ) : (
        <Link to="/" className="inline-block text-xl font-semibold">BreedingBoard</Link>
      )}
    </div>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const { user, loading, signIn } = useAuth();
  const [isResetPassword, setIsResetPassword] = useState(false);
  const [isSettingNewPassword, setIsSettingNewPassword] = useState(
    initialLinkType === 'recovery' || initialLinkType === 'invite',
  );
  const isInvite = initialLinkType === 'invite';
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
  });

  const { register: registerReset, handleSubmit: handleSubmitReset, formState: { errors: resetErrors } } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
  });

  const { register: registerNewPassword, handleSubmit: handleSubmitNewPassword, formState: { errors: newPasswordErrors } } = useForm<NewPasswordFormData>({
    resolver: zodResolver(newPasswordSchema),
  });

  // Check for password recovery event
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsSettingNewPassword(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Only redirect if user is logged in AND not in password setting mode
    if (user && !loading && !isSettingNewPassword) {
      navigate('/');
    }
  }, [user, loading, navigate, isSettingNewPassword]);

  const onSubmit = async (data: AuthFormData) => {
    setIsSubmitting(true);
    
    try {
      {
        const { error } = await signIn(data.email, data.password);
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            toast.error('Feil e-post eller passord');
          } else {
            toast.error(error.message);
          }
        } else {
          toast.success('Logget inn!');
        }
      }
    } catch (err) {
      toast.error('Noe gikk galt. Prøv igjen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onResetPassword = async (data: ResetFormData) => {
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${window.location.origin}/auth`,
      });
      
      if (error) {
        toast.error(error.message);
      } else {
        toast.success('E-post sendt! Sjekk innboksen din for å tilbakestille passordet.');
        setIsResetPassword(false);
      }
    } catch (err) {
      toast.error('Noe gikk galt. Prøv igjen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSetNewPassword = async (data: NewPasswordFormData) => {
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password,
      });
      
      if (error) {
        toast.error(error.message);
      } else {
        toast.success(isInvite ? 'Velkommen! Kontoen din er klar.' : 'Passord oppdatert! Du kan nå logge inn med ditt nye passord.');
        setIsSettingNewPassword(false);
        // Clear the URL hash
        window.history.replaceState(null, '', window.location.pathname);
        navigate('/');
      }
    } catch (err) {
      toast.error('Noe gikk galt. Prøv igjen.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Set new password view (after clicking reset link)
  if (isSettingNewPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card/95 p-6 shadow-lg shadow-primary/5">
          <div className="text-center space-y-2">
            <AuthBrand />
            <h1 className="text-2xl font-bold">{isInvite ? 'Velkommen!' : 'Sett nytt passord'}</h1>
            <p className="text-muted-foreground">
              {isInvite ? 'Velg et passord for kontoen din.' : 'Skriv inn ditt nye passord nedenfor.'}
            </p>
          </div>

          <form onSubmit={handleSubmitNewPassword(onSetNewPassword)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">{isInvite ? 'Passord' : 'Nytt passord'}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <PasswordInput
                  id="new-password"
                  visibilityLabel={isInvite ? 'passord' : 'nytt passord'}
                  autoComplete="new-password"
                  placeholder="••••••"
                  className="pl-10"
                  {...registerNewPassword('password')}
                />
              </div>
              {newPasswordErrors.password && (
                <p className="text-sm text-destructive">{newPasswordErrors.password.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Bekreft passord</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <PasswordInput
                  id="confirm-password"
                  visibilityLabel="bekreftet passord"
                  autoComplete="new-password"
                  placeholder="••••••"
                  className="pl-10"
                  {...registerNewPassword('confirmPassword')}
                />
              </div>
              {newPasswordErrors.confirmPassword && (
                <p className="text-sm text-destructive">{newPasswordErrors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {isInvite ? 'Opprett konto' : 'Oppdater passord'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Reset password view
  if (isResetPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card/95 p-6 shadow-lg shadow-primary/5">
          <div className="text-center space-y-2">
            <AuthBrand />
            <h1 className="text-2xl font-bold">Glemt passord</h1>
            <p className="text-muted-foreground">
              Skriv inn e-postadressen din, så sender vi deg en lenke for å tilbakestille passordet.
            </p>
          </div>

          <form onSubmit={handleSubmitReset(onResetPassword)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-email">E-post</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="din@epost.no"
                  className="pl-10"
                  {...registerReset('email')}
                />
              </div>
              {resetErrors.email && (
                <p className="text-sm text-destructive">{resetErrors.email.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Send tilbakestillingslenke
            </Button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setIsResetPassword(false)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-4 w-4" />
              Tilbake til innlogging
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl border bg-card/95 p-6 shadow-lg shadow-primary/5">
        <div className="text-center space-y-2">
          <AuthBrand heading />
          <p className="text-muted-foreground">
            Logg inn for å fortsette
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-post</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="din@epost.no"
                className="pl-10"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Passord</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute z-10 left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="••••••"
                className="pl-10"
                {...register('password')}
              />
            </div>
            {errors.password && (
              <p className="text-sm text-destructive">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            Logg inn
          </Button>
        </form>

        <div className="text-center">
          <button
            type="button"
            onClick={() => setIsResetPassword(true)}
            className="text-sm text-primary hover:text-primary/80 transition-colors"
          >
            Glemt passord?
          </button>
        </div>

        <div className="space-y-3">
          <p className="text-center text-sm text-muted-foreground">
            Nye kontoer opprettes med invitasjon.
          </p>
          <Button asChild className="w-full">
            <Link to="/">Meld interesse</Link>
          </Button>
        </div>
        <p className="text-center text-sm">
          <Link to="/personvern" className="text-muted-foreground underline hover:text-foreground">
            Personvern
          </Link>
        </p>
        <p className="text-center text-xs text-muted-foreground">© 2026 NevaSky's</p>
      </div>
    </div>
  );
}
