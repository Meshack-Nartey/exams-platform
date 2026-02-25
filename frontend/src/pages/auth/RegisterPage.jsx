import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../../api/auth'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', studentId: '', email: '', password: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      await register({ fullName: form.fullName, studentId: form.studentId, email: form.email, password: form.password })
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const Field = ({ label, name, type = 'text', placeholder, required = true }) => (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">{label}</label>
      <input
        type={type}
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        className="dk-input"
        placeholder={placeholder}
        required={required}
      />
    </div>
  )

  return (
    <div className="min-h-screen bg-page flex items-center justify-center px-6 animate-fade-in">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 mb-8">
          <span className="w-8 h-8 rounded bg-accent flex items-center justify-center text-black font-extrabold">K</span>
          <span className="font-bold text-white text-lg">KNUST Exams</span>
        </div>

        <div className="dk-card p-8">
          <h1 className="text-xl font-bold text-white mb-1">Create an account</h1>
          <p className="text-gray-500 text-sm mb-6">Register as a student to access exams</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full Name"      name="fullName"        placeholder="Kwame Mensah" />
            <Field label="Student ID"     name="studentId"       placeholder="CS/0234/21" required={false} />
            <Field label="Email"          name="email"           type="email"    placeholder="kwame@st.knust.edu.gh" />
            <Field label="Password"       name="password"        type="password" placeholder="Create a password" />
            <Field label="Confirm Password" name="confirmPassword" type="password" placeholder="Repeat your password" />

            <button type="submit" disabled={loading} className="btn-accent w-full py-3 mt-2">
              {loading ? 'Creating account...' : 'Create Account →'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-600 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-accent hover:text-accent-text font-semibold transition-colors">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
