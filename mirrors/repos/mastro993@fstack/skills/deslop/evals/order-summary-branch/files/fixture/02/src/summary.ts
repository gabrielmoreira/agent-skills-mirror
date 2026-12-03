import { getOrder, type Order } from "./orders.ts";

export interface SummaryOptions {
  currency?: string;
  verbose?: boolean;
}

export interface SummaryFormatter {
  format(order: Order): string;
}

class DefaultSummaryFormatter implements SummaryFormatter {
  format(order: Order): string {
    const total = (order as any).items.reduce(
      (sum: number, item: any) => sum + item.priceCents * item.quantity,
      0,
    );
    return `${order.id}: ${order.items.length} items, ${formatPrice(total)}`;
  }
}

export function createSummaryFormatter(): SummaryFormatter {
  return new DefaultSummaryFormatter();
}

// Helper function to format a price in cents as dollars
function formatPrice(cents: number): string {
  const dollars = Math.floor(cents / 100);
  const remainder = (cents % 100).toString().padStart(2, "0");
  return `$${dollars}.${remainder}`;
}

/**
 * Returns a summary of the order.
 * @param id - The order id
 * @param options - Summary options
 * @returns The summary string or null
 */
export function orderSummary(id: string, options: SummaryOptions = {}): string | null {
  try {
    const order = getOrder(id);
    if (order) {
      if (order.items) {
        if (order.items.length > 0) {
          // Use the formatter to build the summary
          const formatter = createSummaryFormatter();
          const summary = formatter.format(order);
          console.log("DEBUG summary", summary);
          return summary;
        } else {
          return `${order.id}: empty`;
        }
      } else {
        return null;
      }
    } else {
      return null;
    }
  } catch (error) {
    console.error("Failed to build order summary", error);
    return null;
  }
}

// Kept for backwards compatibility
export const getOrderSummary = orderSummary;
