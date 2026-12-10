import { requireStaff } from "@/lib/auth";
import { getAdminAccounts } from "@/lib/queries";
import { toggleAccountAction } from "@/app/actions/admin";
import { dateTimeVN } from "@/lib/format";
import { Notice } from "@/components/Notice";

type Search = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function AdminAccountsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [staff, accounts] = await Promise.all([requireStaff(), getAdminAccounts()]);

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Tài khoản &amp; quyền</h1>
          <div className="sub">Khóa, mở khóa tài khoản và kiểm tra vai trò nhân viên</div>
        </div>
      </div>

      <Notice error={first(sp.error)} success={first(sp.ok) === "1" ? "Đã cập nhật tài khoản." : undefined} />

      <div className="table-wrap" style={{ background: "#fff" }}>
        <table className="data">
          <thead>
            <tr>
              <th>#</th>
              <th>Tài khoản</th>
              <th>Email</th>
              <th>Loại</th>
              <th>Vai trò</th>
              <th>Ngày tạo</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.MaTK}>
                <td>{account.MaTK}</td>
                <td>
                  <b>{account.HoTen}</b>
                  <div className="muted small">@{account.TenDangNhap}</div>
                </td>
                <td>{account.Email}</td>
                <td>{account.Loai}</td>
                <td>{account.TenVaiTro || "—"}</td>
                <td>{dateTimeVN(account.NgayTao)}</td>
                <td>
                  <span className={`status-pill ${account.TrangThai === "BI_KHOA" ? "cancel" : "done"}`}>
                    {account.TrangThai === "BI_KHOA" ? "Bị khóa" : account.TrangThai}
                  </span>
                </td>
                <td>
                  {account.MaTK === staff.MaTK ? (
                    <span className="muted small">Tài khoản hiện tại</span>
                  ) : (
                    <form action={toggleAccountAction}>
                      <input type="hidden" name="maTK" value={account.MaTK} />
                      <button className="btn btn-sm" type="submit">
                        {account.TrangThai === "BI_KHOA" ? "Mở khóa" : "Khóa"}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
