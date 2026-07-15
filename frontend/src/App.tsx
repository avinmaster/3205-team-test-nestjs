import { JobForm } from './components/JobForm';
import { JobList } from './components/JobList';
import { JobDetails } from './components/JobDetails';

export function App() {
  return (
    <div className="app">
      <header className="app__header">
        <h1>URL Checker</h1>
        <p className="muted">Submit a batch of URLs and watch them get checked asynchronously.</p>
      </header>

      <main className="app__layout">
        <section className="app__sidebar">
          <JobForm />
          <h2>Jobs</h2>
          <JobList />
        </section>

        <section className="app__main">
          <JobDetails />
        </section>
      </main>
    </div>
  );
}
