import toast from 'react-hot-toast';

export const copyText = async (text: string, doneMessage: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(doneMessage);
  } catch {
    toast.error('Could not copy');
  }
};
