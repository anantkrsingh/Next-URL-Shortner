type SubscriptionAccess = {
  plan: string;
  status: string;
  currentPeriodEnd: Date | string | null;
};

export function hasAdvancedPlanAccess(
  subscription: SubscriptionAccess | null | undefined,
  now = Date.now()
): boolean {
  return (
    !!subscription &&
    (subscription.plan === "bulk" || subscription.plan === "enterprise") &&
    subscription.status === "active" &&
    (subscription.currentPeriodEnd === null ||
      new Date(subscription.currentPeriodEnd).getTime() > now)
  );
}
