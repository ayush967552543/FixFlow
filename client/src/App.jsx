import { useState, useEffect } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

function App() {
  const [isLogin, setIsLogin] = useState(true)
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem('user') || 'null')
  )

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const [complaints, setComplaints] = useState([])
  const [workers, setWorkers] = useState([])
  const [selectedWorkers, setSelectedWorkers] = useState({})
  const [showReport, setShowReport] = useState(false)
  const [showWorkerForm, setShowWorkerForm] = useState(false)

  const [workerForm, setWorkerForm] = useState({
    name: '',
    email: '',
    password: ''
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [report, setReport] = useState({
    title: '',
    description: '',
    category: 'Road',
    location: '',
    image: null
  })

  const isAdmin = user?.role === 'admin'
  const isWorker = user?.role === 'worker'
  const isCitizen = user?.role === 'citizen' || (!isAdmin && !isWorker)

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`
  })

  const loadComplaints = async () => {
    try {
      let endpoint = 'my'

      if (isAdmin) endpoint = 'all'
      if (isWorker) endpoint = 'worker/my'

      const response = await fetch(
        `${API}/complaints/${endpoint}`,
        { headers: authHeaders() }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load complaints')
      }

      setComplaints(data.complaints || [])
    } catch (error) {
      console.error('Unable to load complaints:', error)
      setMessage(error.message)
    }
  }

  const loadWorkers = async () => {
    try {
      const response = await fetch(
        `${API}/complaints/workers`,
        { headers: authHeaders() }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load workers')
      }

      setWorkers(data.workers || [])
    } catch (error) {
      console.error('Unable to load workers:', error)
      setMessage(error.message)
    }
  }

  useEffect(() => {
    if (user) {
      loadComplaints()

      if (isAdmin) {
        loadWorkers()
      }
    }
  }, [user])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const endpoint = isLogin ? 'login' : 'register'

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed')
      }

      if (isLogin) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
      } else {
        setMessage('Registration successful. Please sign in.')
        setIsLogin(true)

        setForm({
          name: '',
          email: form.email,
          password: ''
        })
      }
    } catch (error) {
      setMessage(error.message || 'Unable to connect to server')
    } finally {
      setLoading(false)
    }
  }

  const createWorker = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(`${API}/complaints/workers`, {
        method: 'POST',
        headers: {
          ...authHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(workerForm)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to create worker')
      }

      setMessage('Field worker created successfully!')

      setWorkerForm({
        name: '',
        email: '',
        password: ''
      })

      setShowWorkerForm(false)
      await loadWorkers()
    } catch (error) {
      setMessage(error.message || 'Unable to create worker')
    } finally {
      setLoading(false)
    }
  }

  const assignComplaint = async (complaintId) => {
    const workerId = selectedWorkers[complaintId]

    if (!workerId) {
      setMessage('Please select a field worker.')
      return
    }

    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(
        `${API}/complaints/${complaintId}/assign`,
        {
          method: 'PUT',
          headers: {
            ...authHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ workerId })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to assign complaint')
      }

      setMessage('Complaint assigned successfully!')

      setSelectedWorkers(prev => ({
        ...prev,
        [complaintId]: ''
      }))

      await loadComplaints()
    } catch (error) {
      setMessage(error.message || 'Unable to assign complaint')
    } finally {
      setLoading(false)
    }
  }

  const updateComplaintStatus = async (complaintId, status) => {
    setLoading(true)
    setMessage('')

    try {
      const response = await fetch(
        `${API}/complaints/${complaintId}/status`,
        {
          method: 'PUT',
          headers: {
            ...authHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update complaint')
      }

      setMessage(`Complaint marked as ${status}.`)
      await loadComplaints()
    } catch (error) {
      setMessage(error.message || 'Unable to update status')
    } finally {
      setLoading(false)
    }
  }

  const submitComplaint = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const formData = new FormData()

      formData.append('title', report.title)
      formData.append('description', report.description)
      formData.append('category', report.category)
      formData.append('location', report.location)

      if (report.image) {
        formData.append('image', report.image)
      }

      const response = await fetch(`${API}/complaints`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit complaint')
      }

      setReport({
        title: '',
        description: '',
        category: 'Road',
        location: '',
        image: null
      })

      setShowReport(false)
      setMessage('Complaint submitted successfully!')

      await loadComplaints()
    } catch (error) {
      setMessage(error.message || 'Unable to submit complaint')
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setUser(null)
    setComplaints([])
    setWorkers([])
    setMessage('')
  }

  if (!user) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="brand">
            <div className="brand-icon">F</div>
            <h1>FixFlow</h1>
          </div>

          <p className="tagline">Report. Assign. Resolve.</p>

          <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>

          <p className="subtitle">
            {isLogin
              ? 'Sign in to manage local issues.'
              : 'Join your community on FixFlow.'}
          </p>

          <form onSubmit={handleAuth}>
            {!isLogin && (
              <label>
                Full name
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </label>

            <button type="submit" disabled={loading}>
              {loading
                ? 'Please wait...'
                : isLogin
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          {message && <p className="message">{message}</p>}

          <p className="switch-text">
            {isLogin
              ? "Don't have an account?"
              : 'Already have an account?'}

            <button
              className="switch-button"
              onClick={() => {
                setIsLogin(!isLogin)
                setMessage('')
              }}
            >
              {isLogin ? 'Create account' : 'Sign in'}
            </button>
          </p>
        </section>
      </main>
    )
  }

  const pending = complaints.filter(
    c => c.status === 'Pending'
  ).length

  const resolved = complaints.filter(
    c => c.status === 'Resolved'
  ).length

  const assigned = complaints.filter(
    c => c.status === 'Assigned'
  ).length

  const inProgress = complaints.filter(
    c => c.status === 'In Progress'
  ).length

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">F</div>
          <h1>FixFlow</h1>
        </div>

        <p className="side-label">MENU</p>

        <div className="nav-item active">
          ▦ &nbsp; Dashboard
        </div>

        {isCitizen && (
          <>
            <button
              className="nav-item"
              onClick={() => setShowReport(true)}
            >
              ＋ &nbsp; Report an Issue
            </button>

            <button
              className="nav-item"
              onClick={() => {
                setShowReport(false)
                document
                  .getElementById('my-complaints')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              ☷ &nbsp; My Complaints
            </button>
          </>
        )}

        {isAdmin && (
          <>
            <button
              className="nav-item"
              onClick={() => {
                document
                  .getElementById('my-complaints')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              ☷ &nbsp; All Complaints
            </button>

            <button
              className="nav-item"
              onClick={() => {
                setShowWorkerForm(true)
                document
                  .getElementById('worker-section')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              + &nbsp; Manage Workers
            </button>
          </>
        )}

        {isWorker && (
          <button
            className="nav-item"
            onClick={() => {
              document
                .getElementById('my-complaints')
                ?.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            ☷ &nbsp; Assigned Complaints
          </button>
        )}

        <button className="logout-btn" onClick={logout}>
          ↪ &nbsp; Logout
        </button>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h2>
              {isAdmin
                ? 'Admin Dashboard'
                : isWorker
                  ? 'Field Worker Dashboard'
                  : 'Dashboard'}
            </h2>

            <p>
              {isAdmin
                ? 'Monitor and manage all reported issues.'
                : isWorker
                  ? 'View and resolve your assigned complaints.'
                  : 'Monitor and manage your reported issues.'}
            </p>
          </div>

          <div className="profile">
            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
            <span>{user.name}</span>
          </div>
        </header>

        <section className="welcome">
          <div>
            <h2>Welcome, {user.name}!</h2>
            <p>
              {isAdmin
                ? 'Manage community complaints and track resolution.'
                : isWorker
                  ? 'Handle assigned issues and update their progress.'
                  : "Let's make your community a better place."}
            </p>
          </div>

          {isCitizen && (
            <button
              className="primary-btn"
              onClick={() => {
                setShowReport(true)
                setMessage('')
              }}
            >
              + Report New Issue
            </button>
          )}

          {isAdmin && (
            <button
              className="primary-btn"
              onClick={() => {
                setShowWorkerForm(!showWorkerForm)
                setMessage('')
              }}
            >
              + Create Field Worker
            </button>
          )}
        </section>

        {message && (
          <p className="dashboard-message">{message}</p>
        )}

        {showReport && isCitizen && (
          <section className="report-form">
            <h2>Report a New Issue</h2>

            <form onSubmit={submitComplaint}>
              <label>
                Issue title
                <input
                  value={report.title}
                  onChange={e =>
                    setReport({
                      ...report,
                      title: e.target.value
                    })
                  }
                  placeholder="e.g. Broken road near market"
                  required
                />
              </label>

              <label>
                Description
                <textarea
                  value={report.description}
                  onChange={e =>
                    setReport({
                      ...report,
                      description: e.target.value
                    })
                  }
                  placeholder="Describe the issue..."
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={report.category}
                  onChange={e =>
                    setReport({
                      ...report,
                      category: e.target.value
                    })
                  }
                >
                  <option>Road</option>
                  <option>Water</option>
                  <option>Garbage</option>
                  <option>Streetlight</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Location
                <input
                  value={report.location}
                  onChange={e =>
                    setReport({
                      ...report,
                      location: e.target.value
                    })
                  }
                  placeholder="Enter issue location"
                  required
                />
              </label>

              <label>
                Upload Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={e =>
                    setReport({
                      ...report,
                      image: e.target.files[0] || null
                    })
                  }
                />
              </label>

              {report.image && (
                <div className="image-preview">
                  <img
                    src={URL.createObjectURL(report.image)}
                    alt="Complaint preview"
                    style={{
                      width: '180px',
                      height: '130px',
                      objectFit: 'cover',
                      borderRadius: '8px'
                    }}
                  />
                  <p>{report.image.name}</p>
                </div>
              )}

              <div className="form-actions">
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  {loading ? 'Submitting...' : 'Submit Complaint'}
                </button>

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowReport(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {isAdmin && showWorkerForm && (
          <section
            className="report-form"
            id="worker-section"
          >
            <h2>Create Field Worker</h2>

            <p>
              Register a field worker who can receive and resolve complaints.
            </p>

            <form onSubmit={createWorker}>
              <label>
                Worker name
                <input
                  value={workerForm.name}
                  onChange={e =>
                    setWorkerForm({
                      ...workerForm,
                      name: e.target.value
                    })
                  }
                  placeholder="Enter worker name"
                  required
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  value={workerForm.email}
                  onChange={e =>
                    setWorkerForm({
                      ...workerForm,
                      email: e.target.value
                    })
                  }
                  placeholder="Enter worker email"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={workerForm.password}
                  onChange={e =>
                    setWorkerForm({
                      ...workerForm,
                      password: e.target.value
                    })
                  }
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
              </label>

              <div className="form-actions">
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  {loading ? 'Creating...' : 'Create Worker'}
                </button>

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowWorkerForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="stats">
          <div className="stat-card">
            <span>
              {isWorker ? 'Assigned Complaints' : 'Total Complaints'}
            </span>
            <h2>{complaints.length}</h2>
            <p>
              {isAdmin
                ? 'All reported issues'
                : isWorker
                  ? 'Complaints assigned to you'
                  : 'Your submitted reports'}
            </p>
          </div>

          <div className="stat-card">
            <span>Pending</span>
            <h2>{pending}</h2>
            <p>Awaiting action</p>
          </div>

          <div className="stat-card">
            <span>Resolved</span>
            <h2>{resolved}</h2>
            <p>Successfully completed</p>
          </div>

          {(isAdmin || isWorker) && (
            <>
              <div className="stat-card">
                <span>Assigned</span>
                <h2>{assigned}</h2>
                <p>Assigned to workers</p>
              </div>

              <div className="stat-card">
                <span>In Progress</span>
                <h2>{inProgress}</h2>
                <p>Currently being handled</p>
              </div>
            </>
          )}
        </section>

        {isAdmin && (
          <section className="complaints">
            <div className="section-heading">
              <div>
                <h2>Field Workers</h2>
                <p>Manage your registered field workers.</p>
              </div>

              <button
                className="primary-btn"
                onClick={loadWorkers}
              >
                Refresh
              </button>
            </div>

            {workers.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👷</div>
                <h3>No field workers yet</h3>
                <p>Create a worker account to start assigning complaints.</p>
              </div>
            ) : (
              <div className="complaint-list">
                {workers.map(worker => (
                  <article
                    className="complaint-item"
                    key={worker._id}
                  >
                    <div>
                      <h3>{worker.name}</h3>
                      <p>{worker.email}</p>
                      <small>Field Worker</small>
                    </div>

                    <span className="status assigned">
                      Active
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <section className="complaints" id="my-complaints">
          <div className="section-heading">
            <div>
              <h2>
                {isAdmin
                  ? 'All Complaints'
                  : isWorker
                    ? 'Assigned Complaints'
                    : 'My Complaints'}
              </h2>

              <p>
                {isAdmin
                  ? 'Review and manage complaints submitted by citizens.'
                  : isWorker
                    ? 'View assigned complaints and update their status.'
                    : 'Track the status of your reported issues.'}
              </p>
            </div>

            <button
              className="primary-btn"
              onClick={loadComplaints}
            >
              Refresh
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <h3>No complaints yet</h3>

              <p>
                {isAdmin
                  ? 'No complaints have been submitted yet.'
                  : isWorker
                    ? 'No complaints have been assigned to you yet.'
                    : "You haven't reported any local issues."}
              </p>

              {isCitizen && (
                <button
                  className="primary-btn"
                  onClick={() => setShowReport(true)}
                >
                  + Report an Issue
                </button>
              )}
            </div>
          ) : (
            <div className="complaint-list">
              {complaints.map(complaint => (
                <article
                  className="complaint-item"
                  key={complaint._id}
                >
                  <div>
                    <h3>{complaint.title}</h3>

                    <p>
                      {complaint.category} · {complaint.location}
                    </p>

                    <small>
                      {new Date(
                        complaint.createdAt
                      ).toLocaleDateString()}
                    </small>

                    {isAdmin && complaint.reportedBy && (
                      <p>
                        <strong>Reported by:</strong>{' '}
                        {complaint.reportedBy.name}
                        {' · '}
                        {complaint.reportedBy.email}
                      </p>
                    )}

                    {complaint.assignedTo && (
                      <p>
                        <strong>Assigned to:</strong>{' '}
                        {complaint.assignedTo.name}
                      </p>
                    )}

                    {complaint.description && (
                      <p>{complaint.description}</p>
                    )}

                    {complaint.image && (
                      <div>
                        <img
                          src={`http://localhost:5001${complaint.image}`}
                          alt="Reported issue"
                          style={{
                            display: 'block',
                            width: '140px',
                            maxWidth: '100%',
                            height: '100px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            marginTop: '10px'
                          }}
                        />
                      </div>
                    )}

                    {isAdmin && complaint.status !== 'Resolved' && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '10px',
                          marginTop: '16px'
                        }}
                      >
                        <select
                          style={{
                            width: '260px',
                            maxWidth: '100%'
                          }}
                          value={selectedWorkers[complaint._id] || ''}
                          onChange={e =>
                            setSelectedWorkers(prev => ({
                              ...prev,
                              [complaint._id]: e.target.value
                            }))
                          }
                        >
                          <option value="">Select a field worker</option>

                          {workers.map(worker => (
                            <option
                              key={worker._id}
                              value={worker._id}
                            >
                              {worker.name}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          className="primary-btn"
                          onClick={() => assignComplaint(complaint._id)}
                          disabled={loading || workers.length === 0}
                        >
                          {loading ? 'Please wait...' : 'Assign'}
                        </button>
                      </div>
                    )}

                    {isAdmin && workers.length === 0 &&
                      complaint.status !== 'Resolved' && (
                        <p style={{ marginTop: '10px' }}>
                          No field workers registered yet. Create a worker first.
                        </p>
                      )}

                    {isWorker && complaint.status !== 'Resolved' && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: '10px',
                          marginTop: '16px'
                        }}
                      >
                        {complaint.status === 'Assigned' && (
                          <button
                            className="primary-btn"
                            disabled={loading}
                            onClick={() =>
                              updateComplaintStatus(
                                complaint._id,
                                'In Progress'
                              )
                            }
                          >
                            Start Working
                          </button>
                        )}

                        {complaint.status === 'In Progress' && (
                          <button
                            className="primary-btn"
                            disabled={loading}
                            onClick={() =>
                              updateComplaintStatus(
                                complaint._id,
                                'Resolved'
                              )
                            }
                          >
                            Mark as Resolved
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <span
                    className={`status ${complaint.status
                      .toLowerCase()
                      .replaceAll(' ', '-')}`}
                  >
                    {complaint.status}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App