import { NonNullableFormBuilder } from '@angular/forms';

import { DATE_FORMATS, INSTANCE_COLORS, LANGUAGES, STRUCTURE_TYPES } from '../../core/catalog';
import * as rules from '../../core/rules';

/** Formulaire de la demande, partagé par ses quatre étapes. */
export const createRequestForm = (builder: NonNullableFormBuilder) =>
  builder.group({
    organization: ['', rules.required('Indiquez le nom de votre organisation.')],
    structureType: STRUCTURE_TYPES[0],
    country: ['', rules.required('Indiquez votre pays.')],
    address: '',
    fullName: ['', rules.required('Indiquez votre nom complet.')],
    email: ['', rules.email],
    phone: ['', rules.phone],
    instanceName: ['', rules.required('Donnez un nom à l’instance.')],
    subdomain: ['', rules.subdomain],
    language: LANGUAGES[0].value,
    startDate: ['', rules.notPast],
    trialLabel: '',
    patientLabel: '',
    visitLabel: '',
    mandatoryCriteria: false,
    visitAlerts: false,
    preBilling: false,
    preBillingNeeds: '',
    color: INSTANCE_COLORS[0].value,
    dateFormat: DATE_FORMATS[0],
    message: '',
    consent: [false, rules.accepted('Votre accord est nécessaire pour traiter la demande.')],
  });

export type RequestFormGroup = ReturnType<typeof createRequestForm>;
export type RequestValues = ReturnType<RequestFormGroup['getRawValue']>;
