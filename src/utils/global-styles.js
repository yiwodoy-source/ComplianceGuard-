export const GS = `
  /* ── ComplianceGuard Global Styles ── */
  @keyframes fadeUp {
    0% { opacity: 0; transform: translateY(12px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    0% { opacity: 0; }
    100% { opacity: 1; }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }
  @keyframes slideIn {
    0% { opacity: 0; transform: translateX(30px); }
    100% { opacity: 1; transform: translateX(0); }
  }
  @keyframes ping {
    75%, 100% { transform: scale(2); opacity: 0; }
  }

  .fadeUp { animation: fadeUp 0.5s ease-out both; }
  .fadeIn { animation: fadeIn 0.5s ease-out both; }
  .spin { animation: spin 0.8s linear infinite; }

  /* Custom scrollbar */
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }

  /* Basic resets */
  input, select, textarea, button { font-family: 'Outfit', sans-serif; }
  
  /* Additional SaaS utility classes */
  .glass {
    background: rgba(255, 255, 255, 0.03);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.05);
  }
`;
