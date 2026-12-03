// Saisie d'une séance, une fois rentré : distance, durée et ressenti, puis
// les récompenses. Pas de chrono pendant la course : le coureur court avec
// sa montre (ou sans rien) et remplit ensuite.
// Écran pensé pour être lu dehors : noir sur blanc, gros caractères, gros boutons.

import { useState } from 'react'
import { formaterDuree, lireDuree } from '../domaine/format'
import { type Activite, type SeancePrevue, VERSION_DONNEES } from '../domaine/modele'
import { type Badge, ECHELLE_RPE, calculerBadges, nouveauxBadges, serieEnCours } from '../domaine/motivation'
import { nouvelId, useCoach } from './Etat'

function Saisie({ seance, enregistrer, quitter }: { seance: SeancePrevue; enregistrer: (a: Activite) => Promise<void>; quitter: () => void }) {
  const { jour } = useCoach()
  // Distance et durée sont préremplies avec le prévu : si la séance s'est passée comme prévu, il ne reste que le ressenti à donner.
  const [km, setKm] = useState(String(seance.distanceKm).replace('.', ','))
  const [duree, setDuree] = useState(formaterDuree(seance.dureeMin * 60))
  // Rien n'est présélectionné pour le ressenti, pour ne pas influencer la réponse.
  const [rpe, setRpe] = useState<number | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const niveau = rpe !== null ? ECHELLE_RPE[rpe - 1] : null

  async function valider() {
    if (rpe === null) return setErreur('Indiquez votre ressenti, de 1 à 10.')
    const dureeS = lireDuree(duree)
    const texteKm = km.trim().replace(',', '.')
    const distanceM = texteKm === '' ? 0 : Number(texteKm) * 1000
    if (!dureeS) return setErreur('Écrivez la durée comme 45:00 ou 1:05:00 (un nombre seul compte en minutes).')
    if (!Number.isFinite(distanceM) || distanceM < 0 || distanceM > 300000) return setErreur('Indiquez la distance en kilomètres, par exemple 8,5.')
    await enregistrer({
      id: nouvelId(),
      version: VERSION_DONNEES,
      date: seance.date <= jour ? seance.date : jour,
      source: 'manuel',
      distanceM: Math.round(distanceM),
      dureeS,
      tours: [],
      commentaire: '',
      rpe,
      seanceId: seance.id,
    })
  }

  return (
    <div className="soleil">
      <header className="soleil-tete">
        <button type="button" className="soleil-lien" onClick={quitter}>
          Plus tard
        </button>
        <span>{seance.titre}</span>
        <span />
      </header>

      <section className="soleil-fait" aria-labelledby="fait-titre">
        <h1 id="fait-titre" className="soleil-question">
          Ce que vous avez fait
        </h1>
        <div className="soleil-champs">
          <label>
            <span>Distance (km)</span>
            <input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} />
          </label>
          <label>
            <span>Durée</span>
            <input value={duree} onChange={(e) => setDuree(e.target.value)} placeholder="45:00" />
          </label>
        </div>
        <p className="soleil-note">Prérempli avec le prévu : corrigez si besoin. Vous pourrez aussi importer le fichier .fit de votre montre depuis le journal.</p>
      </section>

      <div className="soleil-centre">
        <p className="soleil-question" id="rpe-question">
          Comment était la séance, dans l’ensemble ?
        </p>
        <p className="soleil-mesure soleil-mesure-rpe" aria-live="polite">
          {rpe ?? '–'}
          <small> / 10</small>
        </p>
        <p className="soleil-titre">{niveau ? niveau.nom : 'Touchez un chiffre'}</p>
        <p className="soleil-detail">{niveau ? niveau.repere : `Prévu pour cette séance : ${seance.rpeVise}`}</p>
      </div>
      <input
        className="soleil-curseur"
        type="range"
        min={1}
        max={10}
        step={1}
        value={rpe ?? seance.rpeVise}
        onChange={(e) => setRpe(Number(e.target.value))}
        aria-labelledby="rpe-question"
        aria-valuetext={niveau ? `${rpe} : ${niveau.nom}` : 'non renseigné'}
      />
      <div className="soleil-graduations">
        {ECHELLE_RPE.map((n) => (
          <button key={n.valeur} type="button" className={rpe === n.valeur ? 'soleil-chiffre soleil-chiffre-actif' : 'soleil-chiffre'} aria-label={`${n.valeur} : ${n.nom}`} aria-pressed={rpe === n.valeur} onClick={() => setRpe(n.valeur)}>
            {n.valeur}
          </button>
        ))}
      </div>
      {erreur && (
        <p className="soleil-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="soleil-boutons">
        <button type="button" className="soleil-bouton soleil-bouton-plein" disabled={rpe === null} onClick={valider}>
          Enregistrer
        </button>
      </div>
    </div>
  )
}

function Bravo({ seance, rpe, badges, serie, fermer }: { seance: SeancePrevue; rpe: number; badges: Badge[]; serie: number; fermer: () => void }) {
  const ecart = rpe - seance.rpeVise
  const lecture =
    ecart >= 2
      ? 'Plus dur que prévu. Ce n’est pas grave une fois : la prochaine séance facile doit l’être vraiment.'
      : ecart <= -2
        ? 'Plus facile que prévu : bon signe. Ne changez rien aux allures sans nouvelle évaluation.'
        : 'Ressenti conforme à ce qui était prévu : la séance a fait son travail.'
  return (
    <div className="soleil">
      <div className="soleil-centre">
        <p className="soleil-titre">Séance enregistrée</p>
        <p className="soleil-detail">{lecture}</p>
        {serie > 0 && (
          <p className="soleil-serie">
            Série en cours : <strong>{serie}</strong> semaine{serie > 1 ? 's' : ''}
          </p>
        )}
        {badges.map((b) => (
          <div key={b.id} className="soleil-badge">
            <span className="medaille" aria-hidden="true" />
            <div>
              <strong>Nouveau badge : {b.nom}</strong>
              <br />
              {b.description}
            </div>
          </div>
        ))}
      </div>
      <div className="soleil-boutons">
        <button type="button" className="soleil-bouton soleil-bouton-plein" onClick={fermer}>
          Terminer
        </button>
      </div>
    </div>
  )
}

export function EcranSeance({ seance, fermer }: { seance: SeancePrevue; fermer: () => void }) {
  const { donnees, plan, jour, enregistrerActivite } = useCoach()
  const [bilan, setBilan] = useState<{ rpe: number; badges: Badge[]; serie: number } | null>(null)

  async function enregistrer(activite: Activite) {
    const avant = calculerBadges(donnees.activites, plan, jour)
    const apres = [...donnees.activites, activite]
    await enregistrerActivite(activite)
    setBilan({ rpe: activite.rpe!, badges: nouveauxBadges(avant, calculerBadges(apres, plan, jour)), serie: serieEnCours(apres, plan, jour) })
  }

  if (!bilan) return <Saisie seance={seance} enregistrer={enregistrer} quitter={fermer} />
  return <Bravo seance={seance} rpe={bilan.rpe} badges={bilan.badges} serie={bilan.serie} fermer={fermer} />
}
