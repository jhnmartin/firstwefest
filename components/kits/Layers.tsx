"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  RiEyeLine,
  RiEyeOffLine,
  RiLockLine,
  RiLockUnlockLine,
} from "@remixicon/react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { ElementMenuItems, type ElementActions } from "./ElementMenu";
import type { Details } from "./details";
import {
  layerName,
  registryEntry,
  type ElementPatch,
  type KitElement,
} from "./model";

export const LAYERS_DROP_ID = "layers";

const BackgroundIcon = registryEntry("background").icon;

// One line in the layers list. Drag it to reorder, double-click to rename.
function LayerItem({
  element,
  details,
  isSelected,
  isRenaming,
  onSelect,
  onRename,
  onRenameDone,
  onPatch,
}: {
  element: KitElement;
  details: Details;
  isSelected: boolean;
  isRenaming: boolean;
  onSelect: (event: React.MouseEvent) => void;
  onRename: () => void;
  onRenameDone: (name: string | null) => void;
  onPatch: (patch: ElementPatch) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });
  const Icon = registryEntry(element.type).icon;
  const name = layerName(element, details);

  return (
    <SidebarMenuItem
      ref={setNodeRef}
      className={cn("group/layer", isDragging && "z-10 opacity-80")}
      style={{
        // Layers only move up and down.
        transform: transform ? `translateY(${transform.y}px)` : undefined,
        transition,
      }}
      onContextMenu={onSelect}
    >
      {isRenaming ? (
        <Input
          autoFocus
          defaultValue={name}
          aria-label="Layer name"
          onFocus={(event) => event.target.select()}
          onBlur={(event) => onRenameDone(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") onRenameDone(null);
          }}
        />
      ) : (
        <>
          <SidebarMenuButton
            isActive={isSelected}
            onClick={onSelect}
            onDoubleClick={onRename}
            className={cn(
              "cursor-grab touch-none pr-14!",
              element.hidden && "opacity-50",
            )}
            {...attributes}
            {...listeners}
          >
            <Icon />
            <span>{name}</span>
          </SidebarMenuButton>
          {/* Shown on hover, and kept in view while switched on. */}
          <SidebarMenuAction
            aria-label={element.locked ? "Unlock" : "Lock"}
            className={cn(
              "right-7",
              !element.locked &&
                "opacity-0 group-hover/layer:opacity-100 focus-visible:opacity-100",
            )}
            onClick={() => onPatch({ locked: !element.locked })}
          >
            {element.locked ? <RiLockLine /> : <RiLockUnlockLine />}
          </SidebarMenuAction>
          <SidebarMenuAction
            aria-label={element.hidden ? "Show" : "Hide"}
            className={cn(
              !element.hidden &&
                "opacity-0 group-hover/layer:opacity-100 focus-visible:opacity-100",
            )}
            onClick={() => onPatch({ hidden: !element.hidden })}
          >
            {element.hidden ? <RiEyeOffLine /> : <RiEyeLine />}
          </SidebarMenuAction>
        </>
      )}
    </SidebarMenuItem>
  );
}

// The elements on the focused asset, top-most first: the top of the list is
// the front of the flyer. Also a drop zone for tools, filling the rest of
// the sidebar.
export function Layers({
  elements,
  details,
  selectedIds,
  actions,
  onSelect,
  onPatch,
}: {
  elements: KitElement[];
  details: Details;
  selectedIds: string[];
  actions: ElementActions;
  onSelect: (ids: string[]) => void;
  onPatch: (id: string, patch: ElementPatch) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: LAYERS_DROP_ID });
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const topFirst = [...elements].reverse();

  // A plain click picks one layer; Shift, Ctrl or Cmd adds or removes it. A
  // right-click keeps a selection it lands inside.
  function select(id: string, event: React.MouseEvent) {
    const included = selectedIds.includes(id);
    if (event.type === "contextmenu") {
      if (!included) onSelect([id]);
    } else if (event.shiftKey || event.metaKey || event.ctrlKey) {
      onSelect(
        included
          ? selectedIds.filter((item) => item !== id)
          : [...selectedIds, id],
      );
    } else {
      onSelect([id]);
    }
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div
            ref={setNodeRef}
            className={cn(
              "flex flex-1 flex-col rounded-md",
              isOver && "ring-2 ring-ring",
            )}
          />
        }
      >
        {elements.length === 0 && (
          <Empty className="mx-2 mb-2 border">
            <EmptyHeader>
              <EmptyTitle>No elements yet</EmptyTitle>
              <EmptyDescription>
                Drag an element from the toolbar here or onto the flyer.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <SidebarMenu>
          <SortableContext
            items={topFirst.map((element) => element.id)}
            strategy={verticalListSortingStrategy}
          >
            {topFirst.map((element) => (
              <LayerItem
                key={element.id}
                element={element}
                details={details}
                isSelected={selectedIds.includes(element.id)}
                isRenaming={element.id === renamingId}
                onSelect={(event) => select(element.id, event)}
                onRename={() => setRenamingId(element.id)}
                onRenameDone={(name) => {
                  setRenamingId(null);
                  if (name === null) return;
                  // Typing the text back in hands the name back to it.
                  const auto = layerName({ ...element, name: "" }, details);
                  onPatch(element.id, {
                    name: name.trim() === auto ? "" : name.trim(),
                  });
                }}
                onPatch={(patch) => onPatch(element.id, patch)}
              />
            ))}
          </SortableContext>
          {/* Every asset has a background, behind everything else. It is
              what the editor shows when nothing is selected. */}
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={selectedIds.length === 0}
              onClick={() => onSelect([])}
            >
              <BackgroundIcon />
              <span>Background</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ElementMenuItems
          actions={actions}
          onRename={
            selectedIds.length === 1
              ? () => setRenamingId(selectedIds[0])
              : undefined
          }
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}
