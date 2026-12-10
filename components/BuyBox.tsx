"use client";

import { useMemo, useState } from "react";
import type { VariantRow } from "@/lib/queries";
import { COLOR_HEX } from "@/lib/constants";
import { vnd } from "@/lib/format";
import { addToCartAction } from "@/app/actions/cart";

export function BuyBox({
  maSP,
  giaNiemYet,
  variants,
}: {
  maSP: number;
  giaNiemYet: number;
  variants: VariantRow[];
}) {
  const colors = useMemo(() => {
    const seen: string[] = [];
    for (const v of variants) if (!seen.includes(v.MauSac)) seen.push(v.MauSac);
    return seen;
  }, [variants]);

  const [color, setColor] = useState(colors[0] || "");
  const sizesForColor = variants.filter((v) => v.MauSac === color);
  const [stt, setStt] = useState<number>(
    sizesForColor.find((v) => Number(v.KhaDung) > 0)?.STT || sizesForColor[0]?.STT || 0
  );
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");

  const selected = variants.find((v) => v.STT === stt) || variants[0];
  const available = Number(selected?.KhaDung || 0);
  const price = Number(selected?.GiaBan || giaNiemYet);
  const listPrice = Number(giaNiemYet);
  const off = listPrice > price ? Math.round(((listPrice - price) / listPrice) * 100) : 0;

  function pickColor(nextColor: string) {
    setColor(nextColor);
    const options = variants.filter((v) => v.MauSac === nextColor);
    const next = options.find((v) => Number(v.KhaDung) > 0) || options[0];
    setStt(next?.STT || 0);
    setQty(1);
  }

  function pickSize(nextStt: number) {
    const variant = variants.find((v) => v.STT === nextStt);
    if (variant && Number(variant.KhaDung) > 0) {
      setStt(nextStt);
      setQty(1);
    }
  }

  return (
    <>
      <div className="pdp-price">
        <span className="price-main">{vnd(price)}</span>
        {off > 0 ? <span className="price-list">{vnd(listPrice)}</span> : null}
        {off > 0 ? <span className="off-pill">-{off}%</span> : null}
      </div>
      <div className="benefit-row">
        <span className="pill orange">Freeship đơn từ 200K</span>
        <span className="pill">Đổi trả 60 ngày</span>
        <span className="pill">Giao hàng toàn quốc</span>
      </div>

      <div className="option-label">
        <span>Màu sắc: {color}</span>
      </div>
      <div className="color-row">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            className={`swatch-btn ${c === color ? "active" : ""}`}
            style={{ background: COLOR_HEX[c] || "#ddd" }}
            title={c}
            aria-label={c}
            onClick={() => pickColor(c)}
          />
        ))}
      </div>

      <div className="option-label">
        <span>Kích thước</span>
        <span>Bảng size</span>
      </div>
      <div className="size-row">
        {sizesForColor.map((v) => (
          <button
            key={v.STT}
            type="button"
            className={`size-btn ${v.STT === stt ? "active" : ""}`}
            disabled={Number(v.KhaDung) <= 0}
            onClick={() => pickSize(v.STT)}
          >
            {v.KichCo}
          </button>
        ))}
      </div>

      <form action={addToCartAction} onSubmit={(e) => {
        if (available <= 0) {
          e.preventDefault();
          setError("Phiên bản này đã hết hàng.");
        }
      }}>
        <input type="hidden" name="maSP" value={maSP} />
        <input type="hidden" name="sttp" value={selected?.STT || 0} />
        <input type="hidden" name="quantity" value={qty} />
        <div className="buy-row">
          <div className="qty">
            <button
              type="button"
              aria-label="Giảm"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              −
            </button>
            <input type="number" value={qty} readOnly aria-label="Số lượng" />
            <button
              type="button"
              aria-label="Tăng"
              onClick={() => setQty((q) => Math.min(99, Math.max(1, available), q + 1))}
            >
              +
            </button>
          </div>
          <button type="submit" className="btn btn-black" disabled={available <= 0}>
            {available > 0 ? "Thêm vào giỏ" : "Hết hàng"}
          </button>
        </div>
      </form>
      {error ? <div className="error-box" style={{ marginTop: 10 }}>{error}</div> : null}
      <div className="stock-note">
        {available > 0 ? `Còn ${available} sản phẩm` : "Tạm hết hàng"} · SKU {selected?.SKU || "—"}
      </div>
    </>
  );
}
