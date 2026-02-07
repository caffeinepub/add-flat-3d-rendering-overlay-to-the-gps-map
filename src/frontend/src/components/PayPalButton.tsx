import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Loader2, Crown } from 'lucide-react';
import { useIsDiscountedUser } from '@/hooks/useQueries';
import { useInternetIdentity } from '@/hooks/useInternetIdentity';

interface PayPalButtonProps {
  amount: string;
  currency: string;
  productName: string;
}

declare global {
  interface Window {
    paypal?: any;
  }
}

export default function PayPalButton({ amount, currency, productName }: PayPalButtonProps) {
  const paypalRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const { identity } = useInternetIdentity();
  const { data: isDiscounted, isLoading: checkingAccess } = useIsDiscountedUser(userEmail);

  const isAuthenticated = !!identity;

  // Get user email from localStorage or prompt
  useEffect(() => {
    if (isAuthenticated) {
      const storedEmail = localStorage.getItem('userEmail');
      if (storedEmail) {
        setUserEmail(storedEmail);
      } else {
        // Prompt for email if not stored
        const email = prompt('Please enter your email address:');
        if (email) {
          localStorage.setItem('userEmail', email);
          setUserEmail(email);
        }
      }
    }
  }, [isAuthenticated]);

  // Load PayPal SDK - must be called unconditionally
  useEffect(() => {
    // Skip loading if user has premium access
    if (isAuthenticated && isDiscounted) {
      return;
    }

    if (window.paypal) {
      setSdkReady(true);
      return;
    }

    const script = document.createElement('script');
    const clientId = 'sb';
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=${currency}`;
    script.async = true;
    
    script.onload = () => {
      setSdkReady(true);
    };

    script.onerror = () => {
      setPaymentError('Failed to load PayPal SDK. Please refresh the page and try again.');
    };

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [currency, isAuthenticated, isDiscounted]);

  // Render PayPal button when SDK is ready - must be called unconditionally
  useEffect(() => {
    // Skip rendering if user has premium access or SDK not ready
    if (isAuthenticated && isDiscounted) {
      return;
    }

    if (!sdkReady || !window.paypal || !paypalRef.current) return;

    if (paypalRef.current) {
      paypalRef.current.innerHTML = '';
    }

    window.paypal
      .Buttons({
        style: {
          layout: 'vertical',
          color: 'blue',
          shape: 'rect',
          label: 'buynow',
          height: 45,
        },
        createOrder: (data: any, actions: any) => {
          return actions.order.create({
            purchase_units: [
              {
                description: productName,
                amount: {
                  currency_code: currency.toUpperCase(),
                  value: amount,
                },
              },
            ],
            application_context: {
              shipping_preference: 'NO_SHIPPING',
            },
          });
        },
        onApprove: async (data: any, actions: any) => {
          try {
            const order = await actions.order.capture();
            console.log('Payment successful:', order);

            setPaymentSuccess(true);
            setPaymentError(null);
          } catch (error) {
            console.error('Error processing payment:', error);
            setPaymentError('Payment was successful but failed to record. Please contact support with your transaction ID.');
          }
        },
        onError: (err: any) => {
          console.error('PayPal error:', err);
          setPaymentError('An error occurred during payment. Please try again.');
        },
        onCancel: (data: any) => {
          console.log('Payment cancelled:', data);
          setPaymentError('Payment was cancelled. You can try again when ready.');
        },
      })
      .render(paypalRef.current);
  }, [sdkReady, amount, currency, productName, isAuthenticated, isDiscounted]);

  // Now we can do conditional rendering after all hooks are called
  // Check if user has premium access (including reserved email)
  if (isAuthenticated && isDiscounted) {
    return (
      <Card className="w-full max-w-md mx-auto border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <Crown className="h-5 w-5" />
            Premium Access Granted
          </CardTitle>
          <CardDescription>You have full access to all features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Badge variant="default" className="w-full justify-center py-2">
              Free Access - No Payment Required
            </Badge>
            <p className="text-sm text-muted-foreground text-center">
              Thank you for being a valued user. All premium features are available to you at no cost.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show loading state while checking access
  if (isAuthenticated && checkingAccess) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Checking Access...</CardTitle>
          <CardDescription>Verifying your account status</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!sdkReady) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardHeader>
          <CardTitle>Support SecureScan</CardTitle>
          <CardDescription>Loading payment options...</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (paymentSuccess) {
    return (
      <Card className="w-full max-w-md mx-auto border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="h-5 w-5" />
            Payment Successful!
          </CardTitle>
          <CardDescription>Thanks for supporting SecureScan by PeterbuiltWL</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your payment has been processed successfully. We appreciate your support in helping us maintain and improve SecureScan.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Support SecureScan</CardTitle>
        <CardDescription>
          Help us maintain and improve this security tool
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {paymentError && (
          <Alert variant="destructive">
            <AlertDescription>{paymentError}</AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Amount:</span>
            <span className="font-semibold">
              {currency.toUpperCase()} {amount}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Product:</span>
            <span className="font-semibold">{productName}</span>
          </div>
        </div>

        <div ref={paypalRef} className="min-h-[45px]" />

        <p className="text-xs text-center text-muted-foreground">
          Secure payment powered by PayPal
        </p>
      </CardContent>
    </Card>
  );
}
