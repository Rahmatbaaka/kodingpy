import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import CourseLearn from './pages/CourseLearn.jsx';
import Courses from './pages/Courses.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EventLobby from './pages/EventLobby.jsx';
import EventProblemWorkspace from './pages/EventProblemWorkspace.jsx';
import Events from './pages/Events.jsx';
import EventStandings from './pages/EventStandings.jsx';
import Landing from './pages/Landing.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Login from './pages/Login.jsx';
import MyProblems from './pages/MyProblems.jsx';
import ProblemForm from './pages/ProblemForm.jsx';
import ProblemWorkspace from './pages/ProblemWorkspace.jsx';
import Problems from './pages/Problems.jsx';
import Register from './pages/Register.jsx';
import AdminCourses from './pages/admin/AdminCourses.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminEvents from './pages/admin/AdminEvents.jsx';
import AdminReviewDetail from './pages/admin/AdminReviewDetail.jsx';
import AdminReviews from './pages/admin/AdminReviews.jsx';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:courseId" element={<CourseDetail />} />
        <Route path="/courses/:courseId/learn" element={<CourseLearn />} />
        <Route path="/problems" element={<Problems />} />
        <Route path="/problems/create" element={<ProblemForm />} />
        <Route path="/problems/:slug" element={<ProblemWorkspace />} />
        <Route path="/problems/:slug/edit" element={<ProblemForm />} />
        <Route path="/my-problems" element={<MyProblems />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:slug" element={<EventLobby />} />
        <Route
          path="/events/:slug/problem/:letter"
          element={<EventProblemWorkspace />}
        />
        <Route path="/events/:slug/standings" element={<EventStandings />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/courses" element={<AdminCourses />} />
        <Route path="/admin/reviews" element={<AdminReviews />} />
        <Route
          path="/admin/reviews/:problemId"
          element={<AdminReviewDetail />}
        />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
