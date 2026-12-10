import { createContext, useContext } from 'react';

export interface FieldContextValue {
  id: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

export const FieldContext = createContext<FieldContextValue | null>(null);

interface ControlProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false' | 'grammar' | 'spelling';
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
}

/**
 * Menggabungkan prop kontrol (Input, Textarea, Select) dengan `Field` pembungkusnya:
 * id untuk `<label for>`, `aria-describedby` ke helper/error, dan `aria-invalid`.
 * Prop yang diberikan langsung ke kontrol tetap menang.
 */
export function useFieldControl<P extends ControlProps>(props: P) {
  const field = useContext(FieldContext);
  const { invalid: invalidProp, ...rest } = props;
  const invalid = invalidProp ?? field?.invalid ?? false;
  const describedBy =
    [field?.describedBy, rest['aria-describedby']].filter(Boolean).join(' ') || undefined;
  return {
    invalid,
    controlProps: {
      ...rest,
      id: rest.id ?? field?.id,
      required: rest.required ?? field?.required,
      disabled: rest.disabled ?? field?.disabled,
      'aria-describedby': describedBy,
      'aria-invalid': invalid ? true : rest['aria-invalid'],
    },
  };
}
