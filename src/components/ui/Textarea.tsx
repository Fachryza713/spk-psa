import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { useFieldControl } from './field-context';
import { fieldBase, fieldState } from './field-styles';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

/** Textarea min 88 px, padding 12 px (§B10.2). */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, rows = 3, ...props },
  ref,
) {
  const { invalid, controlProps } = useFieldControl(props);
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(fieldBase, fieldState(invalid), 'min-h-[88px] resize-y p-3', className)}
      {...controlProps}
    />
  );
});
