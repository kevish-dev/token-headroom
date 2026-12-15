import { WorkloadWorksheet } from "./workload-worksheet";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="container brand"><span className="brand-mark" aria-hidden="true">↗</span>TokenHeadroom</div>
      </header>
      <main className="container">
        <div className="intro">
          <h1>What does your AI cost?</h1>
          <p>Estimate your monthly LLM API spend, one workload at a time.</p>
        </div>
        <WorkloadWorksheet />
      </main>
    </>
  );
}
