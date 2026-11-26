import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useAppDispatch, useAppSelector } from '@/lib/hooks'
import { loggedOut, sessionEstablished } from '@/lib/auth'
import { apiClient } from '@/lib/apiClient'
import {
  useChangePasswordMutation,
  useGetMeQuery,
  useLogoutMutation,
  useUpdateMeMutation,
} from '@/features/auth/authApi'
import { useTheme } from '@/providers/ThemeProvider'
import { Link } from 'react-router-dom'

function requestError(error: unknown) {
  if (error && typeof error === 'object' && 'data' in error)
    return (
      (error as { data?: { message?: string } }).data?.message ||
      'Please check your details and try again.'
    )
  return 'Please check your connection and try again.'
}

export function SettingsPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const authUser = useAppSelector((state) => state.auth.user)
  const token = useAppSelector((state) => state.auth.accessToken)
  const { data } = useGetMeQuery()
  const user = data?.user || authUser
  const { resolvedTheme, setTheme } = useTheme()
  const [updateMe, profileResult] = useUpdateMeMutation()
  const [changePassword, passwordResult] = useChangePasswordMutation()
  const [logout, logoutResult] = useLogoutMutation()
  const [name, setName] = useState(user?.name || '')
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const { user: updatedUser } = await updateMe({ name, avatarUrl: avatarUrl || null }).unwrap()
      dispatch(sessionEstablished({ user: updatedUser }))
      toast.success('Profile saved.')
    } catch (error) {
      toast.error(requestError(error))
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      await changePassword({ currentPassword, newPassword }).unwrap()
      dispatch(loggedOut())
      dispatch(apiClient.util.resetApiState())
      toast.success('Password changed. Please log in again.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(requestError(error))
    }
  }

  async function signOut() {
    try {
      await logout().unwrap()
    } catch {
      /* Clear the local session even if the server session expired. */
    }
    dispatch(loggedOut())
    dispatch(apiClient.util.resetApiState())
    navigate('/login', { replace: true })
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Settings"
        description="Manage your profile, sign-in details, and preferences."
      />
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-semibold">Notification preferences</p>
            <p className="mt-1 text-sm text-muted">Choose in-app, email, and push channels.</p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/settings/notifications">Manage notifications</Link>
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your name and avatar are shown across your workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid max-w-2xl gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-name">Full name</Label>
              <Input
                id="settings-name"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-email">Email address</Label>
              <Input id="settings-email" type="email" value={user?.email || ''} disabled />
              <p className="text-xs text-muted">Email changes are not available here.</p>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="settings-avatar">Avatar URL</Label>
              <Input
                id="settings-avatar"
                type="url"
                placeholder="https://example.com/avatar.png"
                value={avatarUrl}
                onChange={(event) => setAvatarUrl(event.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button disabled={profileResult.isLoading}>
                {profileResult.isLoading ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Changing your password signs you out of this session.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePassword} className="grid max-w-2xl gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="updated-password">New password</Label>
              <Input
                id="updated-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button variant="outline" disabled={passwordResult.isLoading}>
                {passwordResult.isLoading ? 'Updating…' : 'Update password'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>Manage the current browser session.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">This device · Current session</p>
            <p className="mt-1 text-xs text-muted">
              Your sign-in is refreshed securely using an httpOnly cookie. Other active sessions are
              not exposed by this API.
            </p>
            <p className="mt-2 text-xs text-muted">
              Session token: {token ? 'Active' : 'Not signed in'}
            </p>
          </div>
          <Button variant="outline" disabled={logoutResult.isLoading} onClick={signOut}>
            Sign out
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>
            Choose a light or dark workspace. System mode follows your device preference.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Button
            variant={resolvedTheme === 'light' ? 'default' : 'outline'}
            onClick={() => setTheme('light')}
          >
            Light
          </Button>
          <Button
            variant={resolvedTheme === 'dark' ? 'default' : 'outline'}
            onClick={() => setTheme('dark')}
          >
            Dark
          </Button>
          <div className="ml-1 flex items-center gap-2">
            <Switch
              id="system-theme"
              checked={localStorage.getItem('theme') === 'system'}
              onCheckedChange={(checked) => setTheme(checked ? 'system' : resolvedTheme)}
            />
            <Label htmlFor="system-theme">Use system setting</Label>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
