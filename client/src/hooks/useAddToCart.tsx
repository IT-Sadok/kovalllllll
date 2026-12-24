import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { addToCart, getCartItems } from '../api/cart';
import { getErrorMessage } from '../api/errors';
import ToastMessage from '../components/ui/ToastMessage';
import { useCartStore } from '../store/cartStore';

interface AddToCartVariables {
  productId: string;
  productName: string;
  quantity: number;
}

export const useAddToCart = () => {
  const queryClient = useQueryClient();
  const setItemCount = useCartStore((state) => state.setItemCount);

  return useMutation({
    mutationFn: ({ productId, quantity }: AddToCartVariables) => addToCart(productId, quantity),
    onSuccess: async (_, { productId, productName, quantity }) => {
      toast.success(
        <ToastMessage
          title="Added to cart"
          detail={quantity > 1 ? `${productName}, ${quantity} pcs` : productName}
          action={<Link to="/cart">View cart</Link>}
        />,
        { duration: 4000 },
      );
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
      const items = await getCartItems();
      setItemCount(items.length);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'Failed to add to cart'));
    },
  });
};
