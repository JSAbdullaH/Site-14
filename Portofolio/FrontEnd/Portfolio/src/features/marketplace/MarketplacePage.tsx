import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import AppShell from "@/shared/components/AppShell";
import EmptyState from "@/shared/components/EmptyState";
import DeviceIcon from "@/shared/components/DeviceIcon";
import { isAdmin } from "@/shared/lib/auth";
import { DEVICE_TYPE_LABEL } from "@/shared/lib/deviceTypes";
import type { DeviceType } from "@/shared/lib/deviceTypes";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProductCard from "./components/ProductCard";
import CartPanel from "./components/CartPanel";
import CheckoutDialog from "./components/CheckoutDialog";
import OrdersList from "./components/OrdersList";
import { listOrders, listProducts } from "./api";
import type { CartLine, Order, Product } from "./types";
import { t } from "@/i18n";

export default function MarketplacePage() {
  const admin = isAdmin();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [vatPercent, setVatPercent] = useState(15);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [type, setType] = useState<DeviceType | "all">("all");
  const [tab, setTab] = useState("shop");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    try {
      const res = await listProducts();
      setProducts(res.data);
      setVatPercent(res.vat_percent);
    } catch (err) {
      setProducts([]);
      setError((err as Error).message);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    if (!admin) return;
    try {
      setOrders((await listOrders()).data);
    } catch (err) {
      setOrders([]);
      setError((err as Error).message);
    }
  }, [admin]);

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, [loadProducts, loadOrders]);

  const lines: CartLine[] = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, quantity]) => ({ product: products?.find((p) => p.id === id), quantity }))
        .filter((l): l is CartLine => Boolean(l.product) && l.quantity > 0),
    [cart, products],
  );

  const types = useMemo(() => [...new Set((products ?? []).map((p) => p.device_type))], [products]);
  const shown = (products ?? []).filter((p) => type === "all" || p.device_type === type);

  const setQuantity = (id: string, quantity: number) =>
    setCart((c) => {
      const next = { ...c };
      if (quantity <= 0) delete next[id];
      else next[id] = quantity;
      return next;
    });

  return (
    <AppShell title={t("nav.marketplace")} subtitle={t("market.subtitle")}>
      {error && <p className="mb-5 rounded-md bg-danger-bg px-4 py-3 text-sm font-medium text-danger">{error}</p>}

      {placed && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-ok/30 bg-ok-bg px-5 py-4 text-sm text-ok">
          <CheckCircle2 className="size-5" />
          <p className="flex-1">
            {t("market.order")} <span className="font-mono font-medium">{placed.reference_number}</span>{" "}
            {t("market.placedDesc", { count: placed.device_count })}
          </p>
          <Link to="/devices" className="font-medium underline-offset-2 hover:underline">
            {t("market.view")}
          </Link>
        </div>
      )}

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList className="mb-6">
          <TabsTrigger value="shop">{t("market.shop")}</TabsTrigger>
          {admin && <TabsTrigger value="orders">{t("market.myOrders")}{orders?.length ? ` · ${orders.length}` : ""}</TabsTrigger>}
        </TabsList>

        <TabsContent value="shop">
          {!admin && (
            <p className="mb-5 rounded-md bg-info-bg px-4 py-3 text-sm text-info">{t("market.onlyAdmin")}</p>
          )}

          {types.length > 1 && (
            <div className="mb-5 inline-flex flex-wrap rounded-md border p-0.5" role="group" aria-label={t("market.filter")}>
              {(["all", ...types] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={type === kind}
                  onClick={() => setType(kind)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium ${
                    type === kind ? "bg-secondary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {kind !== "all" && <DeviceIcon type={kind} className="size-3.5" />}
                  {kind === "all" ? t("admin.allDevices") : DEVICE_TYPE_LABEL[kind]}
                </button>
              ))}
            </div>
          )}

          <div className={`grid gap-6 ${admin ? "lg:grid-cols-[1fr_320px]" : ""}`}>
            {products === null ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-96 w-full rounded-xl" />
                ))}
              </div>
            ) : shown.length === 0 ? (
              <EmptyState title={t("market.none")} description={t("market.noneHint")} />
            ) : (
              <div className="grid content-start gap-8 p-2 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    canBuy={admin}
                    inCart={cart[p.id] ?? 0}
                    onAdd={() => setQuantity(p.id, Math.min(p.stock, (cart[p.id] ?? 0) + 1))}
                    onRemove={() => setQuantity(p.id, (cart[p.id] ?? 0) - 1)}
                  />
                ))}
              </div>
            )}

            {admin && (
              <CartPanel lines={lines} vatPercent={vatPercent} onQuantity={setQuantity} onCheckout={() => setCheckoutOpen(true)} />
            )}
          </div>
        </TabsContent>

        {admin && (
          <TabsContent value="orders">
            {orders === null ? (
              <Skeleton className="h-40 w-full" />
            ) : orders.length === 0 ? (
              <EmptyState title={t("market.noOrders")} description={t("market.noOrdersHint")} />
            ) : (
              <OrdersList key={orders[0]?.id} orders={orders} />
            )}
          </TabsContent>
        )}
      </Tabs>

      <CheckoutDialog
        open={checkoutOpen}
        lines={lines}
        vatPercent={vatPercent}
        onOpenChange={setCheckoutOpen}
        onPlaced={(order) => {
          setCheckoutOpen(false);
          setCart({});
          setPlaced(order);
          setTab("orders");
          loadOrders();
          loadProducts();
        }}
      />
    </AppShell>
  );
}
