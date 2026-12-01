export default function Hero({ greeting }: { greeting: string }) {
  return (
    <div className="greetingContainer">
      <p className="greeting">{greeting}</p>
      <video className="video" muted autoPlay loop playsInline>
        <source src="/videos/lanas2.mp4" type="video/mp4" />
      </video>
      <div className="pageCover"></div>
    </div>
  );
}
