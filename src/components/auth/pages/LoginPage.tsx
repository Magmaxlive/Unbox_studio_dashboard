import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { loginSchema } from '../../../schemas/auth/loginSchema'
import type { LoginFormValues } from '../../../schemas/auth/loginSchema'
import logo from '../../../assets/images/logo.png'
import { zodValidator } from '../../../lib/validators'
import { Input } from '../../ui/Input'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../../../contexts/AuthContext'



const LoginPage = () => {
    const [serverError,setServerError] = useState("")
    const navigate = useNavigate();
    const {login,sessionNotice} = useAuth();

    const form = useForm({
        defaultValues:{
            email : "",
            password : "",
        } as LoginFormValues,

        onSubmit: async ({value}) => {
            setServerError("");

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
                if (axios.isAxiosError(error)) {
                console.log("Server error:", error.response?.data);
                console.log("Status code:", error.response?.status);

                const message =
                    error.response?.data?.detail ||
                    error.response?.data?.non_field_errors?.[0] ||
                    error.message;

                setServerError(message);
            } else {
                console.error("Unexpected error:", error);
                setServerError("Something went wrong. Please try again.");
            }
            }

        }
    })
  return (
    
<div className="flex min-h-screen items-center justify-center bg-neutral-800 px-4 py-10">
  <div className="flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-white/10 bg-ink text-white shadow-2xl">

    {/* Brand header */}
    <div className="flex flex-col items-center justify-center gap-3 bg-violet px-6 py-5">
      <img
        src={logo}
        alt="Unbox logo"
        className="h-auto w-32 object-contain"
      />
    </div>

    {/* Login content */}
    <div className="px-8 py-4">
      <div className="flex flex-col gap-1 text-center">
        <h4 className="text-xl font-semibold capitalize tracking-wider">
          Welcome back
        </h4>

        <p className="text-sm text-neutral-400">
          Sign in to continue.
        </p>
      </div>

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
                    <label htmlFor={field.name} className="mb-2 block text-sm font-medium text-neutral-200" >Email address</label>
                    <Input field={field} type='email' placeholder='your@example.com' autoComplete='username' />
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
                    <label htmlFor={field.name} className="mb-2 block text-sm font-medium text-neutral-200" >Password</label>
                    <Input field={field} type='password' placeholder='Enter your password' autoComplete='current-password' />
                </div>
            )}

        </form.Field>

        {serverError && (
        <p className="mt-2 text-sm text-center text-red-400" role="alert">
            {serverError}
        </p>
      )}

       <form.Subscribe
       selector={(state) => [state.isSubmitting]}
       >
        {([isSubmitting]) => (
             <button disabled={isSubmitting} type='submit' className='bg-violet py-3 cursor-pointer px-6 w-full text-white rounded-md capitalize font-bold'>
            {isSubmitting ? 'siging in ....' : 'sign in'}
        </button>
        )}

       </form.Subscribe>

      </form>

      <p className="mt-8 text-center text-xs text-neutral-500">
          Unbox Studio · Content Management
    </p>

      
    </div>

  </div>
</div>

  )
}

export default LoginPage
