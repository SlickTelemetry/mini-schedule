"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Event {
  round_number: number;
  country: string;
  location: string;
  official_event_name: string;
  event_date: string;
  event_name: string;
  gmt_offset: string;
  event_format: string;
  id: string;
}

const ScheduleComponent: React.FC = () => {
  const [currentYear, setCurrentYear] = useState<number>(2025);
  const [events, setEvents] = useState<Event[]>([]);
  const [hoveredEventId, setHoveredEventId] = useState<number | null>(null);
  const [nextEventId, setNextEventId] = useState<number | null>(null);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [isMouseInsideComponent, setIsMouseInsideComponent] =
    useState<boolean>(false);
  const [shouldScrollToNextEvent, setShouldScrollToNextEvent] =
    useState<boolean>(false);

  const componentRef = useRef<HTMLDivElement>(null);
  const years = Array.from({ length: 8 }, (_, i) => 2018 + i); // 2018 to 2025
  const eventsContainerRef = useRef<HTMLDivElement>(null);
  const nextEventRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const response = await fetch(`/data/schedule_${currentYear}.json`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        const transformedEvents: Event[] = Object.keys(data.round_number).map(
          (key) => ({
            round_number: data.round_number[key],
            country: data.country[key],
            location: data.location[key],
            official_event_name: data.official_event_name[key],
            event_date: data.event_date[key],
            event_name: data.event_name[key],
            gmt_offset: data.gmt_offset[key],
            event_format: data.event_format[key],
            id: `${currentYear}-${data.round_number[key]}-${Math.random()
              .toString(36)
              .substring(2, 11)}`, // Unique ID for key
          })
        );

        setEvents(transformedEvents);

        // Determine the next event
        const now = new Date();
        const nextEvt = transformedEvents.find(
          (event) => new Date(event.event_date) > now
        );
        setNextEventId(nextEvt ? nextEvt.round_number : null);
      } catch (error) {
        console.error("Failed to load events:", error);
        setEvents([]);
      }
    };

    loadEvents();
  }, [currentYear]);

  // Scroll to the next event when events, nextEventId, or shouldScrollToNextEvent changes
  useEffect(() => {
    if (
      nextEventRef.current &&
      eventsContainerRef.current &&
      (nextEventId !== null || shouldScrollToNextEvent)
    ) {
      const container = eventsContainerRef.current;
      const nextEventElement = nextEventRef.current;

      const containerWidth = container.offsetWidth;
      const eventWidth = nextEventElement.offsetWidth;
      const scrollLeft =
        nextEventElement.offsetLeft - containerWidth / 2 + eventWidth / 2;

      container.scrollTo({
        left: scrollLeft,
        behavior: "smooth",
      });
      setShouldScrollToNextEvent(false); // Reset after scrolling
    }
  }, [events, nextEventId, shouldScrollToNextEvent]);

  const handleMouseEnterComponent = () => {
    setIsMouseInsideComponent(true);
  };

  const handleMouseLeaveComponent = () => {
    setIsMouseInsideComponent(false);
    setHoveredYear(null);
    setHoveredEventId(null);
    setCurrentYear(2025); // This will re-trigger the useEffect to load 2025 data
    setShouldScrollToNextEvent(true); // Trigger scroll to next event on mouse leave
  };

  const handleYearHover = (year: number) => {
    setHoveredYear(year);
    setCurrentYear(year); // Update current year on hover
  };

  const handleYearClick = (year: number) => {
    setCurrentYear(year);
    setHoveredYear(null); // Hide years after selection
  };

  const handleEventHover = (id: number) => {
    setHoveredEventId(id);
  };

  const handleEventLeave = () => {
    setHoveredEventId(null);
  };

  return (
    <motion.div
      ref={componentRef}
      className="flex flex-col items-center justify-center w-full min-h-[400px] overflow-hidden relative mt-[50px] bg-gray-900 text-white"
      onMouseEnter={handleMouseEnterComponent}
      onMouseLeave={handleMouseLeaveComponent}
    >
      <AnimatePresence>
        {isMouseInsideComponent && (
          <motion.div
            className="flex gap-[20px] mb-[20px] absolute top-0 bg-gray-700 bg-opacity-90 px-[20px] py-[10px] rounded-[10px] shadow-lg"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            onMouseLeave={() => {
              setHoveredYear(null);
            }}
          >
            {years.map((year) => (
              <motion.span
                key={year}
                className={`text-base font-semibold cursor-pointer text-gray-400 transition-colors duration-300 ${
                  hoveredYear === year || currentYear === year
                    ? "text-indigo-400"
                    : ""
                }`}
                onMouseEnter={() => handleYearHover(year)}
                onClick={() => handleYearClick(year)}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                {year}
              </motion.span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={eventsContainerRef}
        className="flex gap-[15px] p-[20px] overflow-x-auto w-full justify-start items-center scrollbar scrollbar-thumb-gray-700 scrollbar-track-gray-900"
      >
        {events.map((event) => {
          const isExpanded =
            (isMouseInsideComponent && hoveredEventId === event.round_number) ||
            (!isMouseInsideComponent &&
              nextEventId === event.round_number &&
              currentYear === 2025);

          return (
            <motion.div
              key={event.id} // Use event.id for unique key
              ref={event.round_number === nextEventId ? nextEventRef : null} // Add ref to next event
              className="flex-shrink-0 bg-gray-800 rounded-xl p-4 shadow-lg text-center transition-all duration-300 cursor-pointer h-[160px] flex flex-col justify-between overflow-hidden"
              onMouseEnter={() => handleEventHover(event.round_number)}
              onMouseLeave={handleEventLeave}
              initial={{ width: "120px" }}
              animate={{ width: isExpanded ? "220px" : "120px" }}
              transition={{ duration: 0.2 }}
            >
              <h3 className="text-sm font-bold text-indigo-400 mb-1 leading-tight truncate">
                {event.event_name}
              </h3>
              <p className="text-xs text-gray-300 leading-snug truncate">
                {event.location}, {event.country}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                {new Date(event.event_date).toLocaleDateString()}
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default ScheduleComponent;
