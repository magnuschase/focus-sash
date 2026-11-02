'use client';

import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from '../../lib/cn';
import { Button } from './button';
import { Input } from './input';

export const PasswordInput = ({ className, ...props }: ComponentProps<'input'>) => {
	const [showPassword, setShowPassword] = useState(false);

	return (
		<div className='relative'>
			<Input
				type={showPassword ? 'text' : 'password'}
				className={cn(
					'pr-10 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden', // hides the browser's own toggle
					className
				)}
				{...props}
			/>
			<Button
				type='button'
				variant='ghost'
				size='sm'
				className='absolute top-0 right-0 h-full px-3 hover:bg-transparent'
				onClick={() => setShowPassword((previous) => !previous)}
			>
				{showPassword ? <EyeIcon aria-hidden /> : <EyeOffIcon aria-hidden />}
				<span className='sr-only'>{showPassword ? 'Hide password' : 'Show password'}</span>
			</Button>
		</div>
	);
};
