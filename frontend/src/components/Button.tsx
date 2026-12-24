import type { ComponentProps } from 'react';

const styles = {
    primary: 'bg-accent text-accent-ink hover:opacity-90',
    plain: 'border border-line bg-panel hover:bg-page',
    danger: 'border border-line bg-panel text-danger hover:bg-page',
};

interface ButtonProps extends ComponentProps<'button'> {
    look?: keyof typeof styles;
}

export function Button({ look = 'primary', className = '', ...props }: ButtonProps) {
    return (
        <button
            type="button"
            className={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${styles[look]} ${className}`}
            {...props}
        />
    );
}
