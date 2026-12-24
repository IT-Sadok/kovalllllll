import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { addItemsToCart, getCartItems } from '../api/cart';
import { getErrorMessage } from '../api/errors';
import ToastMessage from '../components/ui/ToastMessage';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import type { BuildItem } from '../types';

export const useAddBuildToCart = () => {
  const user = useAuthStore((state) => state.user);
  const setItemCount = useCartStore((state) => state.setItemCount);
  const navigate = useNavigate();

  const mutation = useMutation({
    mutationFn: (items: BuildItem[]) => addItemsToCart(items),
    onSuccess: async (_, items) => {
      toast.success(
        <ToastMessage
          title="Added to cart"
          detail={items.length === 1 ? '1 part' : `${items.length} parts`}
          action={<Link to="/cart">View cart</Link>}
        />,
        { duration: 4000 },
      );
      const cartItems = await getCartItems();
      setItemCount(cartItems.length);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to add the build to cart'), { duration: 6000 }),
  });

  const addBuildToCart = (items: BuildItem[]) => {
    if (!user) {
      toast.error('Sign in to add parts to your cart');
      navigate('/login');
      return;
    }
    mutation.mutate(items);
  };

  return { addBuildToCart, isPending: mutation.isPending };
};
