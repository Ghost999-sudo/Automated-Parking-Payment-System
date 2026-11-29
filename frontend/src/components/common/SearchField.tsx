import { Search } from 'lucide-react';
import { Input, type InputProps } from './Input';

export type SearchFieldProps = Omit<InputProps, 'leadingIcon' | 'type'>;

export function SearchField(props: SearchFieldProps) {
  return <Input {...props} type="search" leadingIcon={<Search className="h-4 w-4" />} />;
}
