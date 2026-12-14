// Finding tour targets on the page, and waiting for them to render.

export const tourSelector = (name:string) => `[data-tour="${name}"]`

// display:none elements (and anything inside them) have no client rects
const isVisible = (element:Element) => element.getClientRects().length > 0

/** The tour target with this data-tour name, or null if it's missing or hidden. */
export const findTourTarget = (name:string) : Element | null => {
    const element = document.querySelector(tourSelector(name));
    return element && isVisible(element) ? element : null;
}

interface WaitOptions {
    timeout? : number;
    signal? : AbortSignal;
}

/**
 * Resolves with the target once it's in the DOM and visible, or with null
 * after `timeout` ms (empty state, still loading, hidden on mobile, no
 * permission) or when `signal` aborts. Never rejects.
 */
export const waitForElement = (name:string, { timeout = 5000, signal }:WaitOptions = {}) =>
    new Promise<Element | null>((resolve)=>{
        const found = findTourTarget(name);
        if (found || signal?.aborted) {
            resolve(found);
            return;
        }

        let frame = 0;
        const finish = (element:Element | null) => {
            observer.disconnect();
            window.clearTimeout(timer);
            window.cancelAnimationFrame(frame);
            signal?.removeEventListener('abort', onAbort);
            resolve(element);
        }
        const onAbort = () => finish(null);

        // many mutations arrive together while a page renders: check once per frame
        const observer = new MutationObserver(()=>{
            if (frame) return;
            frame = window.requestAnimationFrame(()=>{
                frame = 0;
                const element = findTourTarget(name);
                if (element) finish(element);
            });
        });
        // attributes too: a target can exist but only become visible via a class change
        observer.observe(document.body, { childList : true, subtree : true, attributes : true });

        const timer = window.setTimeout(()=>finish(null), timeout);
        signal?.addEventListener('abort', onAbort);
    })
