import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from '@tanstack/react-form'
import { CheckCircle } from 'lucide-react'
import AuthCard, { authButtonClass, authErrorClass, authLabelClass, authLinkClass } from '../AuthCard'
import { Input } from '../../ui/Input'
import { zodValidator } from '../../../lib/validators'
import { newPasswordSchema, type NewPasswordFormValues } from '../../../schemas/auth/accountSchema'
import { confirmPasswordReset } from '../../../api/auth'
import { getApiErrorMessage,getFieldErrors } from '../../../utlis/apiErros'
// Also used by invitations (?invite=1): "Set your password"
const ResetPasswordPage = () => {
    const [searchParams] = useSearchParams();
    const uid = searchParams.get('uid') ?? '';
    const token = searchParams.get('token') ?? '';
    const isInvite = searchParams.get('invite') === '1';

    const [done, setDone] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState('');

    const form = useForm({
        defaultValues : { password : '', confirm_password : '' } as NewPasswordFormValues,
        onSubmit : async ({ value }) => {
            setFieldErrors({});
            setFormError('');
            if (!newPasswordSchema.safeParse(value).success) return;

            if (value.password !== value.confirm_password) {
                setFieldErrors({ confirm_password : "The passwords don't match." });
                return;
            }

            try {
                await confirmPasswordReset(uid, token, value.password);
                setDone(true);
            } catch (error) {
                const fields = getFieldErrors(error);
                if (fields.new_password) setFieldErrors({ password : fields.new_password });
                else setFormError(getApiErrorMessage(error, 'This link is invalid or has expired. Please request a new one.'));
            }
        },
    });

    if (done) {
        return (
            <AuthCard title={isInvite ? "You're all set" : 'Password updated'}>
                <div className="my-6 flex flex-col items-center gap-4 text-center">
                    <CheckCircle size={40} className="text-green-400" />
                    <p className="text-sm text-neutral-300">
                        {isInvite ? 'Your password is set. Welcome to Unbox!' : 'Your password has been reset.'} You can now log in.
                    </p>
                </div>
                <Link to="/login" className={`${authButtonClass} block text-center`}>Log in</Link>
            </AuthCard>
        )
    }

    return (
        <AuthCard
            title={isInvite ? 'Set your password' : 'Choose a new password'}
            subtitle={isInvite ? 'Welcome to Unbox. Choose a password to finish setting up your account.' : undefined}
        >
            <form
                className="my-6 space-y-5"
                noValidate
                onSubmit={(e)=>{ e.preventDefault(); e.stopPropagation(); void form.handleSubmit(); }}
            >
                <form.Field name="password" validators={{ onBlur : zodValidator(newPasswordSchema.shape.password) }}>
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>New password</label>
                            <Input field={field} type="password" placeholder="At least 8 characters" autoComplete="new-password" />
                            {fieldErrors.password && <p className={authErrorClass}>{fieldErrors.password}</p>}
                        </div>
                    )}
                </form.Field>

                <form.Field name="confirm_password">
                    {(field)=>(
                        <div>
                            <label htmlFor={field.name} className={authLabelClass}>Confirm password</label>
                            <Input field={field} type="password" placeholder="Type it again" autoComplete="new-password" />
                            {fieldErrors.confirm_password && <p className={authErrorClass}>{fieldErrors.confirm_password}</p>}
                        </div>
                    )}
                </form.Field>

                {formError && (
                    <p className="text-center text-sm text-red-400" role="alert">
                        {formError}{' '}
                        {!isInvite && <Link to="/forgot-password" className="underline">Request a new link</Link>}
                    </p>
                )}

                <form.Subscribe selector={(state)=>state.isSubmitting}>
                    {(isSubmitting)=>(
                        <button type="submit" disabled={isSubmitting} className={authButtonClass}>
                            {isSubmitting ? 'Saving…' : isInvite ? 'Set password' : 'Reset password'}
                        </button>
                    )}
                </form.Subscribe>
            </form>
        </AuthCard>
    )
}

export default ResetPasswordPage