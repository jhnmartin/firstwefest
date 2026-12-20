"use client";

import {
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";

export type Order = "front" | "forward" | "backward" | "back";

// What can be done to the selection, from the right-click menus and the
// keyboard alike.
export type ElementActions = {
  hasSelection: boolean;
  canPaste: boolean;
  allLocked: boolean;
  allHidden: boolean;
  copy: () => void;
  cut: () => void;
  paste: () => void;
  duplicate: () => void;
  remove: () => void;
  selectAll: () => void;
  reorder: (order: Order) => void;
  toggleLocked: () => void;
  toggleHidden: () => void;
};

// The items of the right-click menu, shared by the flyer and the layers.
export function ElementMenuItems({
  actions,
  onRename,
}: {
  actions: ElementActions;
  onRename?: () => void;
}) {
  const none = !actions.hasSelection;
  return (
    <>
      <ContextMenuGroup>
        <ContextMenuItem disabled={none} onClick={actions.copy}>
          Copy <ContextMenuShortcut>⌘C</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={none} onClick={actions.cut}>
          Cut <ContextMenuShortcut>⌘X</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={!actions.canPaste} onClick={actions.paste}>
          Paste <ContextMenuShortcut>⌘V</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={none} onClick={actions.duplicate}>
          Duplicate <ContextMenuShortcut>⌘D</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onClick={actions.selectAll}>
          Select all <ContextMenuShortcut>⌘A</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <ContextMenuGroup>
        <ContextMenuItem
          disabled={none}
          onClick={() => actions.reorder("front")}
        >
          Bring to front <ContextMenuShortcut>]</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          disabled={none}
          onClick={() => actions.reorder("forward")}
        >
          Bring forward <ContextMenuShortcut>⌘]</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          disabled={none}
          onClick={() => actions.reorder("backward")}
        >
          Send backward <ContextMenuShortcut>⌘[</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          disabled={none}
          onClick={() => actions.reorder("back")}
        >
          Send to back <ContextMenuShortcut>[</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <ContextMenuGroup>
        {onRename && (
          <ContextMenuItem disabled={none} onClick={onRename}>
            Rename
          </ContextMenuItem>
        )}
        <ContextMenuItem disabled={none} onClick={actions.toggleLocked}>
          {actions.allLocked ? "Unlock" : "Lock"}
          <ContextMenuShortcut>⇧⌘L</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={none} onClick={actions.toggleHidden}>
          {actions.allHidden ? "Show" : "Hide"}
          <ContextMenuShortcut>⇧⌘H</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuGroup>
      <ContextMenuSeparator />
      <ContextMenuGroup>
        <ContextMenuItem
          variant="destructive"
          disabled={none}
          onClick={actions.remove}
        >
          Delete <ContextMenuShortcut>⌫</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuGroup>
    </>
  );
}
