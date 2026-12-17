
import './App.css'
import LoginPage from './components/auth/pages/LoginPage'
import { Route,RouterProvider,createBrowserRouter,createRoutesFromElements,Navigate } from 'react-router-dom'
import ProtectedRoutes from './components/auth/ProtectedRoutes'
import DashboardPage from './components/pages/DashboardPage'
import Unauthorized from './components/pages/Unauthorized'
import NotFound from './components/pages/NotFound'
import GuestRoute from './components/auth/GuestRoute'
import DashboardLayout from './components/layout/DashboardLayout'
import CategoryPage from './components/category/pages/CategoryPage'
import BlogPage from './components/blog/pages/BlogPage'
import BlogFormPage from './components/blog/pages/BlogFormPage'
import RouteErrorPage from './components/pages/RouteErrorPage'
import UserPage from './components/users/pages/UserPage'
import VideoPage from './components/video/pages/VideoPage'
import VideoFormPage from './components/video/pages/VideoFormPage'
import ReviewPage from './components/review/pages/ReviewPage'
import RegisterPage from './components/auth/pages/RegisterPage'
import ForgotPasswordPage from './components/auth/pages/ForgotPasswordPage'
import VerifyEmailPage from './components/auth/pages/VerifyEmailPage'
import ResetPasswordPage from './components/auth/pages/ResetPasswordPage'
import SettingsPage from './components/settings/page/SettingsPage'
import ConfirmEmailChangePage from './components/auth/pages/ConfirmEmailChangePage'
import NotificationsPage from './components/notifications/pages/NotificationPage'
import FeaturedPage from './components/featured/pages/FeaturedPage'


const router = createBrowserRouter(
  createRoutesFromElements(
    <Route errorElement={<RouteErrorPage/>}>
      <Route path='/unauthorized' element={<Unauthorized/>}  />

      {/*guest route  */}
      <Route element={<GuestRoute/>}>
          <Route path='/login' element={<LoginPage/>}  />
          <Route path='/register' element={<RegisterPage/>}  />
          <Route path='/forgot-password' element={<ForgotPasswordPage/>}  />
      </Route>

      {/* links for email open in any browser, logge in or not */}
      <Route path='/verify-email' element={<VerifyEmailPage/>}  />
      <Route path='/confirm-email-change' element={<ConfirmEmailChangePage/>} />
      <Route path='/reset-password' element={<ResetPasswordPage/>}  />
      
      

      {/* Authenticated routes */}
      <Route element={<ProtectedRoutes/>}>
        <Route element={<DashboardLayout/>}>
          <Route errorElement={<RouteErrorPage/>}>
              <Route path='/' element={<Navigate to='/dashboard' replace />}/>
              <Route path='/dashboard'  element={<DashboardPage/>} />
              <Route path='/settings' element={<SettingsPage/>} />
              <Route path='/notifications' element={<NotificationsPage/>} />

              {/* categories */}
              <Route path='/categories'  element={<CategoryPage/>} />

              {/* blogs */}
              <Route path='/blogs'  element={<BlogPage/>} />
              <Route path='/blogs/new'  element={<BlogFormPage/>} />
              <Route path='/blogs/:id/edit'  element={<BlogFormPage/>} />

              {/* videos */}
              <Route path='/videos' element={<VideoPage/>} />
              <Route path='/videos/new' element={<VideoFormPage/>} />
              <Route path='/videos/:id/edit' element={<VideoFormPage/>} />

              {/* Admin only. Nested in the same layout, so moving between any
                  dashboard pages keeps the layout (and a running tour) mounted. */}
              <Route element={<ProtectedRoutes allowedRoles={['admin']}/>}>
                <Route path='/admin/review'  element={<ReviewPage/>} />
                <Route path='/admin/featured'  element={<FeaturedPage/>} />
              </Route>

              {/* super admin only : user management */}
              <Route element={<ProtectedRoutes allowedRoles={['admin']} requireSuperAdmin/>}>
                <Route path='/admin/users'  element={<UserPage/>} />
              </Route>

            </Route>
        </Route>
      </Route>

      {/* unknown routes */}
      <Route path='*' element={<NotFound/>} />
    </Route>
  )
)

function App() {
  

  return (
    <RouterProvider router={router} />
  )
}

export default App
