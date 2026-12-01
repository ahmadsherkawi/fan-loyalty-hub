const ClosedPage = () => (
  <main
    style={{
      minHeight: "100vh",
      backgroundColor: "#0B1220",
      color: "#FFFFFF",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      textAlign: "center",
      fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans Arabic', sans-serif",
    }}
  >
    <div style={{ maxWidth: 560 }}>
      <div
        aria-hidden="true"
        style={{ width: 56, height: 4, borderRadius: 2, backgroundColor: "#00C566", margin: "0 auto 32px" }}
      />
      <h1 style={{ fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.3, margin: 0 }}>
        <span style={{ color: "#00C566" }}>Jamhoor</span> has closed.
      </h1>
      <p style={{ fontSize: "1.125rem", lineHeight: 1.6, marginTop: 12, opacity: 0.85 }}>
        Thanks to everyone who watched with us.
      </p>
      <div dir="rtl" lang="ar" style={{ marginTop: 40 }}>
        <h2 style={{ fontSize: "1.75rem", fontWeight: 700, lineHeight: 1.4, margin: 0 }}>
          <span style={{ color: "#00C566" }}>جمهور</span> توقف.
        </h2>
        <p style={{ fontSize: "1.125rem", lineHeight: 1.7, marginTop: 12, opacity: 0.85 }}>
          شكراً لكل من تابع معنا.
        </p>
      </div>
    </div>
  </main>
);

export default ClosedPage;
