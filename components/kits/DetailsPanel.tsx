"use client";

import { useState } from "react";
import {
  RiAddLine,
  RiCalendarLine,
  RiCloseLine,
  RiStarFill,
  RiStarLine,
} from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { AGES, type Act, type Details } from "./details";

type Update = (patch: Partial<Details>) => void;
type Props = { details: Details; update: Update };

// The keys of Details that hold plain text.
type TextKey = {
  [Key in keyof Details]: Details[Key] extends string ? Key : never;
}[keyof Details];

function TextField({
  details,
  update,
  name,
  label,
  placeholder,
}: Props & { name: TextKey; label: string; placeholder?: string }) {
  const id = `detail-${name}`;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={details[name]}
        onChange={(event) => update({ [name]: event.target.value })}
        placeholder={placeholder}
        autoComplete="off"
      />
    </Field>
  );
}

// A date picker, with a time input beside it when a time is asked for.
function DateField({
  id,
  label,
  date,
  onDateChange,
  time,
  onTimeChange,
}: {
  id: string;
  label: string;
  date: Date | undefined;
  onDateChange: (date: Date | undefined) => void;
  time?: string;
  onTimeChange?: (time: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                id={id}
                variant="outline"
                className="min-w-0 flex-1 justify-between font-normal"
              />
            }
          >
            <span className="truncate">
              {date
                ? date.toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "Pick a date"}
            </span>
            <RiCalendarLine data-icon="inline-end" />
          </PopoverTrigger>
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(next) => {
                onDateChange(next);
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
        {onTimeChange && (
          <Input
            type="time"
            value={time}
            onChange={(event) => onTimeChange(event.target.value)}
            aria-label={`${label} time`}
            className="w-24 shrink-0"
          />
        )}
      </div>
    </Field>
  );
}

const GROUP_CLASS = "px-2 pb-2";

export function EventDetails({ details, update }: Props) {
  return (
    <FieldGroup className={GROUP_CLASS}>
      <TextField
        details={details}
        update={update}
        name="eventName"
        label="Event name"
      />
      <DateField
        id="detail-eventDate"
        label="Event date"
        date={details.eventDate}
        onDateChange={(eventDate) => update({ eventDate })}
      />
      <TextField
        details={details}
        update={update}
        name="tagline"
        label="Tagline"
      />
    </FieldGroup>
  );
}

export function DoorsDetails({ details, update }: Props) {
  return (
    <FieldGroup className={GROUP_CLASS}>
      <DateField
        id="detail-doorsOpen"
        label="Doors open"
        date={details.doorsOpenDate}
        onDateChange={(doorsOpenDate) => update({ doorsOpenDate })}
        time={details.doorsOpenTime}
        onTimeChange={(doorsOpenTime) => update({ doorsOpenTime })}
      />
      <DateField
        id="detail-doorsClose"
        label="Doors close"
        date={details.doorsCloseDate}
        onDateChange={(doorsCloseDate) => update({ doorsCloseDate })}
        time={details.doorsCloseTime}
        onTimeChange={(doorsCloseTime) => update({ doorsCloseTime })}
      />
      <TextField
        details={details}
        update={update}
        name="doorsText"
        label="Doors custom text"
        placeholder="e.g. Doors at 9, 21+"
      />
    </FieldGroup>
  );
}

export function VenueDetails({ details, update }: Props) {
  return (
    <FieldGroup className={GROUP_CLASS}>
      <TextField
        details={details}
        update={update}
        name="venueName"
        label="Venue name"
      />
      <TextField
        details={details}
        update={update}
        name="venueAddress"
        label="Venue address"
      />
    </FieldGroup>
  );
}

// The acts, in billing order. The star marks a headliner.
export function LineupDetails({ details, update }: Props) {
  const { lineup } = details;
  const setAct = (id: string, patch: Partial<Act>) =>
    update({
      lineup: lineup.map((act) => (act.id === id ? { ...act, ...patch } : act)),
    });

  return (
    <div className={`flex flex-col gap-2 ${GROUP_CLASS}`}>
      {lineup.map((act, index) => (
        <div key={act.id} className="flex items-center gap-1">
          <Input
            value={act.name}
            onChange={(event) => setAct(act.id, { name: event.target.value })}
            placeholder="Artist name"
            aria-label={`Act ${index + 1}`}
            autoComplete="off"
            className="min-w-0 flex-1"
          />
          <Toggle
            pressed={act.headliner}
            onPressedChange={(headliner) => setAct(act.id, { headliner })}
            aria-label="Headliner"
          >
            {act.headliner ? <RiStarFill /> : <RiStarLine />}
          </Toggle>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove act"
            onClick={() =>
              update({ lineup: lineup.filter((item) => item.id !== act.id) })
            }
          >
            <RiCloseLine />
          </Button>
        </div>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          update({
            lineup: [
              ...lineup,
              // The first act added is the headliner.
              {
                id: crypto.randomUUID(),
                name: "",
                headliner: lineup.length === 0,
              },
            ],
          })
        }
      >
        <RiAddLine data-icon="inline-start" />
        Add act
      </Button>
    </div>
  );
}

export function TicketDetails({ details, update }: Props) {
  return (
    <FieldGroup className={GROUP_CLASS}>
      <TextField
        details={details}
        update={update}
        name="price"
        label="Price"
        placeholder="e.g. $20 adv / $30 door"
      />
      <Field>
        <FieldLabel htmlFor="detail-age">Age</FieldLabel>
        <Select
          items={AGES}
          value={details.age}
          onValueChange={(age) => update({ age: age ?? "" })}
        >
          <SelectTrigger id="detail-age" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {AGES.map((age) => (
                <SelectItem key={age.value} value={age.value}>
                  {age.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <TextField
        details={details}
        update={update}
        name="dressCode"
        label="Dress code"
      />
      <TextField
        details={details}
        update={update}
        name="ticketLink"
        label="Ticket link"
        placeholder="e.g. tickets.example.com"
      />
    </FieldGroup>
  );
}

export function PresenterDetails({ details, update }: Props) {
  return (
    <FieldGroup className={GROUP_CLASS}>
      <TextField
        details={details}
        update={update}
        name="presentedBy"
        label="Presented by"
      />
      <Field>
        <FieldLabel htmlFor="detail-sponsors">Sponsors</FieldLabel>
        <Input
          id="detail-sponsors"
          value={details.sponsors}
          onChange={(event) => update({ sponsors: event.target.value })}
          autoComplete="off"
        />
        <FieldDescription>Names for now; logos come later.</FieldDescription>
      </Field>
    </FieldGroup>
  );
}
