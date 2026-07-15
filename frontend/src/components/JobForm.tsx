import { useState, type FormEvent } from 'react';
import { useCreateJobMutation } from '../api/jobsApi';
import { useAppDispatch } from '../store/hooks';
import { setActiveJobId } from '../store/uiSlice';

function parseUrls(raw: string): string[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function JobForm() {
  const [raw, setRaw] = useState('');
  const [createJob, { isLoading, error }] = useCreateJobMutation();
  const dispatch = useAppDispatch();

  const urls = parseUrls(raw);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (urls.length === 0) return;

    const { jobId } = await createJob(urls).unwrap();
    dispatch(setActiveJobId(jobId));
    setRaw('');
  }

  return (
    <form className="job-form" onSubmit={handleSubmit}>
      <label htmlFor="urls">URLs (one per line)</label>
      <textarea
        id="urls"
        rows={6}
        placeholder={'https://example.com\nhttps://nestjs.com'}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
      />
      <div className="job-form__footer">
        <span className="job-form__count">{urls.length} URL(s)</span>
        <button type="submit" disabled={urls.length === 0 || isLoading}>
          {isLoading ? 'Starting…' : 'Запустить проверку'}
        </button>
      </div>
      {error && <p className="job-form__error">Could not create the job. Check the URLs and try again.</p>}
    </form>
  );
}
