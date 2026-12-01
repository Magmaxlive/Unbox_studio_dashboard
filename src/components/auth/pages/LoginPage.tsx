import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { loginSchema } from '../../../schemas/auth/loginSchema'
import type { LoginFormValues } from '../../../schemas/auth/loginSchema'
import { zodValidator } from '../../../lib/validators'
import { Input } from '../../ui/Input'
import { useNavigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import { resendVerification } from '../../../api/auth'
import { getApiErrorMessage,getErrorCode,getFieldErrors } from '../../../utlis/apiErros'
import AuthCard , {authButtonClass,authLabelClass,authLinkClass} from '../AuthCard'


const LoginPage = () => {
    const [serverError,setServerError] = useState("")
    const [unverifiedEmail,setUnverifiedEmail] = useState("")
    const [resent,setResent] = useState(false)
    const navigate = useNavigate();
    const {login,sessionNotice,clearSessionNotice} = useAuth();

    const form = useForm({
        defaultValues:{
            email : "",
            password : "",
        } as LoginFormValues,

        onSubmit: async ({value}) => {
            setServerError("");
            setUnverifiedEmail('');
            setResent(false);

            const result = loginSchema.safeParse(value);
            if(!result.success){
                return ;
            }

            // api call
            try {
                await login(result.data.email,result.data.password);
                form.reset()
                navigate("/dashboard", { replace: true });
            } catch (error) {
                setServerError(getApiErrorMessage(error,'Something went wrong. Please try again .'))
                // email not confirmed yet: offer a new link
                if (getErrorCode(error) === 'email_unverified') setUnverifiedEmail(result.data.email);
            }

        },
    });

    const handleResend = async () => {
      try{
        await resendVerification(unverifiedEmail)
      } finally {
        setResent(true);
      }
    }
  return (
    
<AuthCard title='Welcome back' subtitle='Sign in to continue.'>
  

    {sessionNotice && (
        <p className="mt-4 rounded-md border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-center text-sm text-amber-200" role="status">
          {sessionNotice}
        </p>
      )}

      <form
      className='space-y-5 my-5'
      noValidate
      onSubmit={(e)=>{
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
      >

        <form.Field
        name = 'email' 
        validators={{
            onBlur: zodValidator(loginSchema.shape.email)
        }}
        >
            {(field)=>(
                <div className='flex flex-col gap-1'>
                    <label htmlFor={field.name} className={authLabelClass} >Email address</label>
                    <Input 
                      field={{
                          name : field.name,
                          state : field.state,
                          handleBlur : ()=>field.handleBlur(),
                          // typing hides the "session ended" notice
                          handleChange : (value:string)=>{
                              field.handleChange(value);
                              clearSessionNotice();
                          }, 
                        }}
                      type='email' 
                      placeholder='your@example.com' 
                      autoComplete='username' />
                </div>
            )}

        </form.Field>

        <form.Field 
        name = 'password'
        validators={{
            onBlur : zodValidator(loginSchema.shape.password)
        }}
        >
            {(field)=>(
                <div className='flex flex-col gap-1'>
                  <div className="mb-2 flex items-center justify-between">
                      <label htmlFor={field.name} className="mb-2 block text-sm font-medium text-neutral-200" >Password</label>
                      <Link to="/forgot-password" className="text-xs text-neutral-400 hover:text-white">Forgot password?</Link>
                  </div>
                    
                    <Input field={field} type='password' placeholder='Enter your password' autoComplete='current-password' />
                </div>
            )}

        </form.Field>

        {serverError && (
        <div className="mt-2 text-sm text-center text-red-400" role="alert">
            <p>{serverError}</p>
            {unverifiedEmail && (
              <button 
                type="button"
                onClick={handleResend}
                disabled={resent}
                className="mt-2 cursor-pointer text-white underline underline-offset-2 disabled:cursor-default disabled:no-underline disabled:text-neutral-400">
                  {resent ? 'A new confirmation link is on its way.': 'Resend confirmation link'}
              </button>
            )}
        </div>
      )}

       <form.Subscribe
       selector={(state) => [state.isSubmitting]}
       >
        {([isSubmitting]) => (
             <button disabled={isSubmitting} type='submit' className={authButtonClass}>
            {isSubmitting ? 'siging in ....' : 'sign in'}
        </button>
        )}

       </form.Subscribe>

      </form>

      <p className="text-center text-sm text-neutral-400">
            New to Unbox? <Link to="/register" className={authLinkClass}>Become a contributor</Link>
      </p>

      
    </AuthCard>


  )
}

export default LoginPage
