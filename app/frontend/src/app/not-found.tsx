import Link from "next/link";

export default function NotFound() {
  return (
    <div className="lock-screen">
      <div className="lock-card">
        <div className="lock-orb">404</div>
        <h1 className="lock-title">页面不存在</h1>
        <p className="lock-sub">当前原型中没有这个路由。</p>
        <div className="lock-actions">
          <Link className="btn btn-primary" href="/">返回工作台</Link>
        </div>
      </div>
    </div>
  );
}
