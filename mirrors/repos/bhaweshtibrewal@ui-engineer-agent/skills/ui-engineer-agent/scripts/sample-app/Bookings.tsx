// Sample screen of an invented app. Ticket #1234.
export function Bookings() {
  return (
    <section className="p-4 bg-white">
      <h1 style={{ color: "#18181b" }}>Bookings</h1>
      <p className="text-[#737373]">3 lessons today</p>
      <a href="#add" className="text-gray-500">Jump to the form</a>
      <button style={{ background: "#1e4fd8", color: "#fff" }}>Add a lesson</button>
      <Logo fill="#ea4335" /> {/* colour-ok: the colour of another company's sign-in button */}
    </section>
  );
}
