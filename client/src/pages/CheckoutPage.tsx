import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { createOrder, startOrderPayment } from '../api/orders';
import { getErrorMessage } from '../api/errors';
import { useCartStore } from '../store/cartStore';
import { useQueryClient } from '@tanstack/react-query';
import type { Order } from '../types';
import OrderSummary from '../components/checkout/OrderSummary';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import StepLine from '../components/ui/StepLine';

const schema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  addressLine1: z.string().min(5, 'Address is required'),
  addressLine2: z.string().default(''), // required string in ShippingDetails (can be empty)
  city: z.string().min(2, 'City is required'),
  state: z.string().default(''),
  postalCode: z.string().min(3, 'Postal code is required'),
  country: z.string().min(2, 'Country is required'),
  phoneNumber: z.string().min(7, 'Phone number is required'),
});

type FormInput = z.input<typeof schema>;
type FormData = z.output<typeof schema>;

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { setItemCount } = useCartStore();
  const queryClient = useQueryClient();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(schema),
  });

  const openPayment = async (order: Order) => {
    let paymentUrl: string | null = null;
    try {
      const session = await startOrderPayment(order.id);
      paymentUrl = session.url;
      if (session.isPaid) toast.success('Order paid');
    } catch {
      toast.error('Your order is placed, but the payment page did not open. Pay for it from this page.');
    }

    queryClient.invalidateQueries({ queryKey: ['cart'] });
    queryClient.invalidateQueries({ queryKey: ['orders'] });
    setItemCount(0);

    // Replacing the checkout makes the browser's Back button on Stripe return to the order, not to an empty checkout.
    navigate('/orders', { replace: true });
    if (paymentUrl) window.location.assign(paymentUrl);
  };

  const onSubmit = async (data: FormData) => {
    let order: Order;
    try {
      // ShippingDetails has all required fields including addressLine2 as string
      const payload = { ...data, addressLine2: data.addressLine2 ?? '' };
      order = await createOrder(payload);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Failed to place order'));
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      return;
    }

    await openPayment(order);
  };

  return (
    <div className="page-enter max-w-295 mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <h1 className="label-heading text-[30px]">Checkout</h1>
        <StepLine label="Checkout steps" steps={['Cart', 'Delivery', 'Payment']} doneCount={1} currentIndex={1} className="w-full sm:w-110" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid lg:grid-cols-[minmax(0,1fr)_390px] gap-4 lg:gap-6 items-start">
        <div className="rounded-lg border border-line bg-white p-4 sm:p-6">
          <h2 className="label-heading text-[19px] mb-4">Recipient</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              id="checkout-fullName"
              placeholder="John Doe"
              {...register('fullName')}
              error={errors.fullName?.message}
            />
            <Input
              label="Phone number"
              id="checkout-phone"
              type="tel"
              placeholder="+380 50 000 0000"
              {...register('phoneNumber')}
              error={errors.phoneNumber?.message}
            />
          </div>

          <h2 className="label-heading text-[19px] mt-7 mb-4">Delivery address</h2>
          <div className="grid min-[360px]:grid-cols-2 gap-x-3 sm:gap-x-4 gap-y-4">
            <Input
              label="Country"
              id="checkout-country"
              placeholder="Ukraine"
              {...register('country')}
              error={errors.country?.message}
            />
            <Input
              label="State / region (optional)"
              id="checkout-state"
              placeholder="Kyiv Oblast"
              {...register('state')}
              error={errors.state?.message}
            />
            <Input
              label="City"
              id="checkout-city"
              placeholder="Kyiv"
              {...register('city')}
              error={errors.city?.message}
            />
            <Input
              label="Postal code"
              id="checkout-postalCode"
              placeholder="01001"
              {...register('postalCode')}
              error={errors.postalCode?.message}
            />
            <div className="min-[360px]:col-span-2">
              <Input
                label="Address line 1"
                id="checkout-address1"
                placeholder="123 Drone Street"
                {...register('addressLine1')}
                error={errors.addressLine1?.message}
              />
            </div>
            <div className="min-[360px]:col-span-2">
              <Input
                label="Address line 2 (optional)"
                id="checkout-address2"
                placeholder="Apt, suite, unit"
                {...register('addressLine2')}
              />
            </div>
          </div>
        </div>

        <OrderSummary>
          <Button type="submit" variant="fit" size="lg" fullWidth loading={isSubmitting} id="checkout-submit" className="mt-4 mb-2.5">
            Continue to payment
          </Button>
          <p className="text-[13px] text-ink-soft">This places the order and reserves the parts for 30 minutes. You pay by card through Stripe on the next page.</p>
        </OrderSummary>
      </form>
    </div>
  );
};

export default CheckoutPage;
