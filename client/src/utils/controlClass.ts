/** Look of a text input or a select in the product form. */
export const controlClass = (error?: string, missing = false) => {
  let border = 'border-field';
  if (missing) border = 'border-fit-dark';
  if (error) border = 'border-alert';
  return `w-full h-10 px-3 rounded-md border ${border} bg-white text-[15px] text-ink placeholder:text-ink-soft`;
};
