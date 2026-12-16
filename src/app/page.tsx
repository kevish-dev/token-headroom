import { WorkloadWorksheet } from "./workload-worksheet";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="container site-header-inner">
          <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>TokenHeadroom</div>
          <a className="header-link" href="#workload-heading">Workloads</a>
        </div>
      </header>
      <main className="container">
        <div className="intro">
          <h1>Find a better price for your AI workloads.</h1>
          <p>Estimate monthly API spend and compare savings from model changes, caching, and batch processing.</p>
          <a className="button primary" href="#workload-heading">Start with a workload</a>
        </div>
        <WorkloadWorksheet />
      </main>
    </>
  );
}
