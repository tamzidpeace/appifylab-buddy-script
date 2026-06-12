import { z } from 'zod'

/** Single source of truth for form shapes — types derive via z.infer, never hand-written. */

export const LoginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

export const RegisterSchema = z
  .object({
    first_name: z.string().trim().min(1, 'First name is required.').max(100),
    last_name: z.string().trim().min(1, 'Last name is required.').max(100),
    email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    password_confirmation: z.string().min(1, 'Please repeat your password.'),
  })
  .refine((v) => v.password === v.password_confirmation, {
    message: 'Passwords do not match.',
    path: ['password_confirmation'],
  })

export type LoginValues = z.infer<typeof LoginSchema>
export type RegisterValues = z.infer<typeof RegisterSchema>
