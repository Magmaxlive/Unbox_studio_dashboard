import z from "zod";

export const ABOUT_MAX = 500;

// the backend applies Django's full password rules; this catches the obvious ones early
const password = z.string()
    .min(8,'Password should be at least 8 characters.')
    .refine((value)=>!/^\d+$/.test(value),'Use letters too, not only numbers.');

export const registerSchema = z.object({
    name : z.string().trim().min(1,'Please enter your name.').max(150),
    email : z.email({ error: 'Please enter valid email address' }),
    password,
    confirm_password : z.string(),
    about : z.string().max(ABOUT_MAX,`keep it under ${ABOUT_MAX} characters.`),
    agree_to_guidelines : z.boolean(),
});

export const emailSchema = z.object({
    email : z.email({ error : 'Please enter valid email address' })
});

export const newPasswordSchema = z.object({
    password,
    confirm_password : z.string(),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;