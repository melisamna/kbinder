import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Firestore, collection, collectionData, where, query, addDoc, doc, updateDoc, deleteDoc, Timestamp,
} from '@angular/fire/firestore';
import { Observable } from 'rxjs';

interface Photocard {
  id: string;
  albumEra: string;
  estado: string;
  fechaAdquisicion: Timestamp | null;
  grupo: string;
  miembro: string;
  precio: number;
  rareza: string;
  tiendaOrigen: string;
}

interface Intercambio {
  id: string;
  conQuien: string;
  estado: string;
  fecha: Timestamp | null;
  notas: string;
  photocardID: string;
  tipoMovimiento: string;
}

@Component({
  selector: 'app-root',
  imports: [DatePipe, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private firestore = inject(Firestore);
  private colCards = collection(this.firestore, 'photocards');
  private colInter = collection(this.firestore, 'intercambios');

  //consulta todas las fotocards  desde firestore
  photocards = toSignal(
    collectionData(this.colCards, { idField: 'id' }) as Observable<Photocard[]>,
    { initialValue: [] as Photocard[] },
  );

  //consulta photocards filtradas por me falta
  private consultaFaltantes = query(
    this.colCards, where('estado', '==', 'Me falta')
  );

  photocardsFaltantes = toSignal(
    collectionData(this.consultaFaltantes, { idField: 'id' }) as Observable<Photocard[]>,
    { initialValue: [] as Photocard[] },
  );

  //consulta todas los intercambios desde firestore
  intercambios = toSignal(
    collectionData(this.colInter, { idField: 'id' }) as Observable<Intercambio[]>,
    { initialValue: [] as Intercambio[] },
  );

  textoBusqueda = signal('');
  filtroEstado = signal('Todos');

  photocardsFiltradas = computed(() => {
    const texto = this.textoBusqueda().toLowerCase();
    const estadoSel = this.filtroEstado();

    return this.photocards().filter((p) => {
      const cumpleEstado = estadoSel === 'Todos' || p.estado === estadoSel;
      const cumpleTexto =
      !texto ||
      (p.miembro.toLowerCase().includes(texto)) ||
      (p.grupo.toLowerCase().includes(texto)) ||
      (p.albumEra.toLowerCase().includes(texto)) ||
      (p.rareza.toLowerCase().includes(texto)) ||
      (p.tiendaOrigen.toLowerCase().includes(texto));
      return cumpleEstado && cumpleTexto;
    });
  });


  limpiarFiltros() {
    this.textoBusqueda.set('');
    this.filtroEstado.set('Todos');
  }

  private aInput(t: Timestamp | null): string {
    if (!t) return '';
    const d = t.toDate();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${dia}`;
  }

  private aTimestamp(fecha: string): Timestamp | null {
    return fecha ? Timestamp.fromDate(new Date(fecha + 'T12:00:00')) : null;
  }

  nombreCard(id: string): string {
    const p = this.photocards().find((x) => x.id === id);
    return p ? `${p.miembro} · ${p.albumEra}` : 'Photocard no encontrada';
  }

  // ---------- PHOTOCARDS ----------
  mostrarForm = signal(false);
  editandoId = signal<string | null>(null);
  form = this.vacio();

  private vacio() {
    return {
      miembro: '', grupo: '', albumEra: '', rareza: '',
      estado: 'Tengo', precio: 0, tiendaOrigen: '', fecha: '',
    };
  }

  nuevo() {
    this.form = this.vacio();
    this.editandoId.set(null);
    this.mostrarForm.set(true);
  }

  editar(p: Photocard) {
    this.form = {
      miembro: p.miembro ?? '',
      grupo: p.grupo ?? '',
      albumEra: p.albumEra ?? '',
      rareza: p.rareza ?? '',
      estado: p.estado ?? 'Tengo',
      precio: p.precio ?? 0,
      tiendaOrigen: p.tiendaOrigen ?? '',
      fecha: this.aInput(p.fechaAdquisicion),
    };
    this.editandoId.set(p.id);
    this.mostrarForm.set(true);
  }

  cerrar() {
    this.mostrarForm.set(false);
  }

  async guardar() {
    const f = this.form;
    const data = {
      miembro: f.miembro,
      grupo: f.grupo,
      albumEra: f.albumEra,
      rareza: f.rareza,
      estado: f.estado,
      precio: Number(f.precio) || 0,
      tiendaOrigen: f.tiendaOrigen,
      fechaAdquisicion: this.aTimestamp(f.fecha),
    };
    try {
      const id = this.editandoId();
      if (id) {
        await updateDoc(doc(this.firestore, 'photocards', id), data);
      } else {
        await addDoc(this.colCards, data);
      }
      this.cerrar();
    } catch (e) {
      console.error(e);
      alert('No se pudo guardar. Revisa las reglas de Firestore.');
    }
  }

  async eliminar(p: Photocard) {
    if (!confirm(`¿Eliminar la photocard de ${p.miembro}?`)) return;
    try {
      await deleteDoc(doc(this.firestore, 'photocards', p.id));
    } catch (e) {
      console.error(e);
      alert('No se pudo eliminar. Revisa las reglas de Firestore.');
    }
  }

  // ---------- INTERCAMBIOS ----------
  mostrarFormI = signal(false);
  editandoIdI = signal<string | null>(null);
  formI = this.vacioI();

  private vacioI() {
    return {
      tipoMovimiento: 'Intercambio', conQuien: '', photocardID: '',
      estado: 'Pendiente', fecha: '', notas: '',
    };
  }

  nuevoI() {
    this.formI = this.vacioI();
    this.editandoIdI.set(null);
    this.mostrarFormI.set(true);
  }

  editarI(i: Intercambio) {
    this.formI = {
      tipoMovimiento: i.tipoMovimiento ?? 'Intercambio',
      conQuien: i.conQuien ?? '',
      photocardID: i.photocardID ?? '',
      estado: i.estado ?? 'Pendiente',
      fecha: this.aInput(i.fecha),
      notas: i.notas ?? '',
    };
    this.editandoIdI.set(i.id);
    this.mostrarFormI.set(true);
  }

  cerrarI() {
    this.mostrarFormI.set(false);
  }

  async guardarI() {
    const f = this.formI;
    const data = {
      tipoMovimiento: f.tipoMovimiento,
      conQuien: f.conQuien,
      photocardID: f.photocardID,
      estado: f.estado,
      fecha: this.aTimestamp(f.fecha),
      notas: f.notas,
    };
    try {
      const id = this.editandoIdI();
      if (id) {
        await updateDoc(doc(this.firestore, 'intercambios', id), data);
      } else {
        await addDoc(this.colInter, data);
      }
      this.cerrarI();
    } catch (e) {
      console.error(e);
      alert('No se pudo guardar. Revisa las reglas de Firestore.');
    }
  }

  async eliminarI(i: Intercambio) {
    if (!confirm(`¿Eliminar el movimiento con ${i.conQuien}?`)) return;
    try {
      await deleteDoc(doc(this.firestore, 'intercambios', i.id));
    } catch (e) {
      console.error(e);
      alert('No se pudo eliminar. Revisa las reglas de Firestore.');
    }
  }
}