import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { driver, type AllowedButtons, type DriveStep, type Driver } from "driver.js"
import "driver.js/dist/driver.css"
import { useAuth } from "./AuthContext"
import { updateProfile } from "../api/auth"
import { buildTourSteps, TOUR_VERSION, type TourStep } from "../components/tour/tourSteps"
import { findTourTarget, waitForElement } from "../components/tour/waitForElement"

// auto-start only here, and only for users who haven't seen this TOUR_VERSION
const HOME_PATH = '/dashboard'
// how long a step's element may take to render before it shows centred instead
const ELEMENT_TIMEOUT = 5000
// how long a route change may take before we treat it as blocked (unsaved-changes prompt).
// Mid-tour the overlay would hide that prompt, so give up quickly; before the first step
// nothing is on screen yet, so give the user time to answer it.
const ROUTE_TIMEOUT = 3000
const FIRST_ROUTE_TIMEOUT = 15000
// on <body> while the tour is moving to another step
const BUSY_CLASS = 'unbox-tour-busy'
// set when the page is left mid-tour (typed URL, reload, closed tab): saved on the next load
const pendingSeenKey = (userId:string) => `unbox-tour-seen:${userId}`

interface TourContextValue {
    startTour : () => void;
}

const TourContext = createContext<TourContextValue | null>(null)

interface TourProviderProps {
    children : ReactNode;
    // called as a tour starts, e.g. to close the mobile sidebar drawer that would cover targets
    onStart? : () => void;
}

/**
 * The feature tour. Steps can live on different pages: on Next / Back the tour
 * navigates to the step's route, waits for its element, then highlights it.
 * Mounted once in DashboardLayout, so it survives page changes inside the dashboard.
 */
export const TourProvider = ({children, onStart}:TourProviderProps) => {
    const {user, refreshUser} = useAuth();
    const navigate = useNavigate();
    const {pathname, search} = useLocation();

    const driverRef = useRef<Driver | null>(null);
    const stepsRef = useRef<TourStep[]>([]);
    // bumped on every start and end: async work from an older run checks it and stops
    const runRef = useRef(0);
    const waitAbortRef = useRef<AbortController | null>(null);
    const busyRef = useRef(false);
    // the page the tour expects to be on; any other route change was the user's doing
    const tourPathRef = useRef<string | null>(null);
    // ending without counting as seen (logout, layout unmount, blocked navigation)
    const abortRef = useRef(false);

    const locationRef = useRef({ pathname, search });
    const pathWaiterRef = useRef<{ path:string, resolve:(arrived:boolean)=>void } | null>(null);

    const autoStartedRef = useRef(false);
    const savedRef = useRef(false);
    const onStartRef = useRef(onStart);
    useEffect(()=>{ onStartRef.current = onStart; },[onStart]);

    const userId = user?.id;

    const setBusy = useCallback((busy:boolean)=>{
        busyRef.current = busy;
        document.body.classList.toggle(BUSY_CLASS, busy);
    },[])

    // finishing, skipping or closing all count as seen
    const markSeen = useCallback(()=>{
        if (savedRef.current) return;
        savedRef.current = true;
        updateProfile({ tour_version_seen : TOUR_VERSION })
            .then(()=>{
                if (userId) localStorage.removeItem(pendingSeenKey(userId));
                return refreshUser();
            })
            .catch(()=>{
                savedRef.current = false;   // try again next time it ends
            });
    },[refreshUser, userId])

    /** End the tour. counted=false: don't save it as seen. */
    const endTour = useCallback((counted:boolean)=>{
        // stop any step change in progress
        runRef.current += 1;
        waitAbortRef.current?.abort();
        pathWaiterRef.current?.resolve(false);
        setBusy(false);

        const tour = driverRef.current;
        if (!tour) return;
        abortRef.current = !counted;
        if (tour.isActive()) {
            tour.destroy();          // onDestroyed does the rest
        } else {
            // still navigating to the first step: nothing on screen yet
            driverRef.current = null;
            tourPathRef.current = null;
            if (counted) markSeen();
        }
    },[markSeen, setBusy])

    const waitForPath = useCallback((path:string, timeout:number) => new Promise<boolean>((resolve)=>{
        if (locationRef.current.pathname === path) {
            resolve(true);
            return;
        }
        const done = (arrived:boolean) => {
            window.clearTimeout(timer);
            pathWaiterRef.current = null;
            resolve(arrived);
        }
        const timer = window.setTimeout(()=>done(false), timeout);
        pathWaiterRef.current = { path, resolve : done };
    }),[])

    /** Go to step `index`: change page if needed, wait for its element, then show it. */
    const goTo = useCallback(async (index:number)=>{
        const step = stepsRef.current[index];
        if (!step || busyRef.current) return;
        const run = runRef.current;
        setBusy(true);

        try {
            const here = locationRef.current;
            // entering a page: open it in its default state, so filters or bulk mode
            // left in the URL can't hide the parts the tour points at
            const entering = Boolean(step.route) && step.route !== tourPathRef.current;
            if (step.route && (step.route !== here.pathname || (entering && here.search))) {
                const isFirst = !driverRef.current?.isActive();
                tourPathRef.current = step.route;
                navigate(step.route);
                const arrived = await waitForPath(step.route, isFirst ? FIRST_ROUTE_TIMEOUT : ROUTE_TIMEOUT);
                if (run !== runRef.current) return;
                if (!arrived) {
                    // navigation was blocked: leave the page's own prompt visible
                    endTour(false);
                    return;
                }
            } else if (!tourPathRef.current) {
                tourPathRef.current = here.pathname;
            }

            if (step.target) {
                const controller = new AbortController();
                waitAbortRef.current = controller;
                await waitForElement(step.target, { timeout : ELEMENT_TIMEOUT, signal : controller.signal });
                waitAbortRef.current = null;
                if (run !== runRef.current) return;
            }

            const tour = driverRef.current;
            if (!tour) return;
            // the step's element function finds the target, or null for a centred popover
            if (tour.isActive()) tour.moveTo(index);
            else tour.drive(index);
        } finally {
            if (run === runRef.current) setBusy(false);
        }
    },[navigate, endTour, setBusy, waitForPath])

    const startTour = useCallback(()=>{
        if (!user) return;
        endTour(false);            // a tour already running is replaced, not counted

        const steps = buildTourSteps(user);
        if (!steps.length) return;
        stepsRef.current = steps;
        abortRef.current = false;
        savedRef.current = false;
        tourPathRef.current = null;
        onStartRef.current?.();

        const driveSteps : DriveStep[] = steps.map((step, index)=>({
            // re-resolved each time the step is shown; null gives a centred popover
            ...(step.target ? { element : (()=>findTourTarget(step.target!)) as () => Element } : {}),
            popover : {
                title : step.title,
                description : step.description,
                side : step.side,
                align : 'start',
                // no greyed-out Back on the first step
                ...(index === 0 ? { showButtons : ['next', 'close'] as AllowedButtons[] } : {}),
            },
        }));

        const tour = driver({
            steps : driveSteps,
            showProgress : true,
            progressText : '{{current}} of {{total}}',
            nextBtnText : 'Next',
            prevBtnText : 'Back',
            doneBtnText : 'Finish',
            popoverClass : 'unbox-tour',
            overlayOpacity : 0.55,
            stagePadding : 6,
            stageRadius : 10,
            smoothScroll : true,
            allowClose : true,
            overlayClickBehavior : 'none',     // a stray click shouldn't end the tour
            disableActiveInteraction : true,   // no clicking through to the page mid-tour
            onNextClick : ()=>{
                const index = tour.getActiveIndex();
                if (index !== undefined) void goTo(index + 1);
            },
            onPrevClick : ()=>{
                const index = tour.getActiveIndex();
                if (index) void goTo(index - 1);
            },
            onDoneClick : ()=>tour.destroy(),
            onPopoverRender : (popover, {index})=>{
                // "3 of 9" sits above the title; the footer keeps just the buttons
                popover.title.before(popover.progress);

                // "Skip tour" on the left; the last step only needs Finish
                popover.footer.querySelector('.unbox-tour-skip')?.remove();
                if (index === undefined || index >= steps.length - 1) return;
                const skip = document.createElement('button');
                skip.type = 'button';
                skip.className = 'unbox-tour-skip';
                skip.textContent = 'Skip tour';
                skip.addEventListener('click', ()=>tour.destroy());
                popover.footer.prepend(skip);
            },
            onDestroyed : ()=>{
                // ignore a run that was already replaced by a newer one
                if (driverRef.current !== tour) return;
                driverRef.current = null;
                tourPathRef.current = null;
                // closed (✕ / Escape) while moving to another step: stop that move
                runRef.current += 1;
                waitAbortRef.current?.abort();
                pathWaiterRef.current?.resolve(false);
                setBusy(false);
                if (!abortRef.current) markSeen();
            },
        });

        driverRef.current = tour;
        void goTo(0);
    },[user, endTour, goTo, markSeen, setBusy])

    // route changes: finish a tour navigation, or end the tour if the user left by other means
    useEffect(()=>{
        locationRef.current = { pathname, search };

        const waiter = pathWaiterRef.current;
        if (waiter) {
            if (waiter.path === pathname) waiter.resolve(true);
            // browser back (or a link) while the tour was changing page
            else endTour(true);
            return;
        }
        // browser back, a link: end cleanly and count it as seen.
        // Same page with a different query (a filter change) isn't leaving.
        if (driverRef.current && tourPathRef.current && pathname !== tourPathRef.current) {
            endTour(true);
        }
    },[pathname, search, endTour])

    // leaving the app mid-tour (typed URL, reload, closed tab) also counts as seen.
    // A request can't be relied on while the page unloads, so note it and save it next load.
    useEffect(()=>{
        if (!userId) return;
        const onPageHide = () => {
            if (driverRef.current && !abortRef.current) {
                localStorage.setItem(pendingSeenKey(userId), String(TOUR_VERSION));
            }
        }
        window.addEventListener('pagehide', onPageHide);
        return () => window.removeEventListener('pagehide', onPageHide);
    },[userId])

    // first visit: start automatically on the dashboard home
    useEffect(()=>{
        if (!user || autoStartedRef.current) return;
        if ((user.tour_version_seen ?? 0) >= TOUR_VERSION) return;

        // left mid-tour last time: save that now instead of starting again
        if (Number(localStorage.getItem(pendingSeenKey(user.id))) >= TOUR_VERSION) {
            autoStartedRef.current = true;
            markSeen();
            return;
        }

        if (pathname !== HOME_PATH) return;

        // let the page settle first; steps wait for their own elements anyway
        const timer = window.setTimeout(()=>{
            autoStartedRef.current = true;
            startTour();
        }, 400);
        return () => window.clearTimeout(timer);
    },[user, pathname, startTour, markSeen])

    // the layout unmounts (logout, session ended): close without counting as seen
    const endTourRef = useRef(endTour);
    useEffect(()=>{ endTourRef.current = endTour; },[endTour]);
    useEffect(()=>()=>endTourRef.current(false),[]);

    return (
        <TourContext.Provider value={{ startTour }}>
            {children}
        </TourContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTour = () => {
    const context = useContext(TourContext);
    if (!context) throw new Error('useTour must be used inside TourProvider');
    return context;
}
