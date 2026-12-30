package org.flippercast.tv;

import android.net.nsd.NsdManager.RegistrationListener;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;
import static org.junit.Assert.*;

public class PairingDiscoveryTest {
    private final List<RegistrationListener> starts = new ArrayList<>();
    private final List<RegistrationListener> stops = new ArrayList<>();
    private boolean rejectStart, rejectStop;
    private final PairingDiscovery discovery = new PairingDiscovery(new PairingDiscovery.Registrar() {
        @Override public void register(RegistrationListener listener) {
            starts.add(listener);
            if (rejectStart) throw new SecurityException();
        }

        @Override public void unregister(RegistrationListener listener) {
            stops.add(listener);
            if (rejectStop) throw new IllegalArgumentException();
        }
    }, Runnable::run);

    @Test public void refreshDoesNotRepeatRegistrationOrWithdrawal() {
        discovery.setVisible(false);
        assertTrue(starts.isEmpty());
        discovery.setVisible(true);
        RegistrationListener first = starts.get(0);
        discovery.setVisible(true);
        first.onServiceRegistered(null);
        discovery.setVisible(true);
        assertEquals(List.of(first), starts);
        assertTrue(stops.isEmpty());
        discovery.setVisible(false);
        discovery.setVisible(false);
        first.onServiceUnregistered(null);
        assertEquals(List.of(first), stops);
    }

    @Test public void closeDuringRegistrationAndReopenIsolatesOldCallbacks() {
        discovery.setVisible(true);
        RegistrationListener old = starts.get(0);
        discovery.setVisible(false);
        assertEquals(List.of(old), stops);
        discovery.setVisible(true);
        RegistrationListener next = starts.get(1);
        assertNotSame(old, next);
        old.onServiceRegistered(null);
        old.onUnregistrationFailed(null, 0);
        next.onServiceRegistered(null);
        discovery.setVisible(true);
        assertEquals(2, starts.size());
        discovery.setVisible(false);
        assertEquals(List.of(old, next), stops);
    }

    @Test public void lateSuccessRetriesRejectedCancellationOnOriginalListener() {
        discovery.setVisible(true);
        RegistrationListener old = starts.get(0);
        rejectStop = true;
        discovery.setVisible(false);
        rejectStop = false;
        discovery.setVisible(true);
        old.onServiceRegistered(null);
        old.onServiceUnregistered(null);
        assertEquals(List.of(old, old), stops);
        discovery.setVisible(false);
        assertSame(starts.get(1), stops.get(2));
    }

    @Test public void withdrawalExceptionAfterSuccessHasBoundedRetry() {
        discovery.setVisible(true);
        RegistrationListener first = starts.get(0);
        first.onServiceRegistered(null);
        rejectStop = true;
        discovery.setVisible(false);
        assertEquals(List.of(first, first), stops);
        rejectStop = false;
        discovery.setVisible(true);
        discovery.setVisible(false);
        assertSame(starts.get(1), stops.get(2));
    }

    @Test public void registrationFailuresWaitForNextOpening() {
        rejectStart = true;
        discovery.setVisible(true);
        discovery.setVisible(true);
        discovery.setVisible(false);
        assertEquals(1, starts.size());

        rejectStart = false;
        discovery.setVisible(true);
        starts.get(1).onRegistrationFailed(null, 0);
        discovery.setVisible(true);
        discovery.setVisible(false);
        assertEquals(2, starts.size());
        assertTrue(stops.isEmpty());

        discovery.setVisible(true);
        assertEquals(3, starts.size());
        discovery.setVisible(false);
        assertEquals(List.of(starts.get(2)), stops);
    }
}
