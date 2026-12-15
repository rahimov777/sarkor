"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import type { ReactElement } from "react";
import { IconButton } from "./IconButton";
import { Icon, type IconName } from "./icons";

export type MenuItem = { label: string; icon?: IconName; onSelect: () => void };

type Props = { items: MenuItem[] } & (
  | {
      /** Accessible name of the ⋮ button, e.g. «Амалҳо: шикоят». */
      label: string;
      /** 36px button inside cards. */
      compact?: boolean;
      trigger?: never;
    }
  | {
      /** A custom button; it must carry its own accessible name. */
      trigger: ReactElement;
      label?: never;
      compact?: never;
    }
);

/** The open list reuses the approved dropdown surface (radius 12, e2, 48px rows). */
export function Menu({ items, label, compact, trigger }: Props) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        {trigger ?? <IconButton icon="more-vertical" label={label ?? ""} compact={compact} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          collisionPadding={16}
          className="z-50 min-w-48 rounded-md border border-border bg-surface shadow-e2"
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.label}
              onSelect={item.onSelect}
              className="focus-ring-inset flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3.5 text-body data-highlighted:bg-surface-alt"
            >
              {item.icon && <Icon name={item.icon} className="text-text-secondary" />}
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
